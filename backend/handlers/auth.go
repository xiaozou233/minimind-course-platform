package handlers

import (
	"net/http"
	"regexp"

	"modelpower-backend/config"
	"modelpower-backend/models"
	"modelpower-backend/utils"

	"github.com/gin-gonic/gin"
)

type RegisterRequest struct {
	Phone    string `json:"phone" binding:"required"`
	Name     string `json:"name" binding:"required"`
	IDCard   string `json:"id_card" binding:"required"`
	Password string `json:"password" binding:"required,min=6"`
}

type LoginRequest struct {
	Phone    string `json:"phone" binding:"required"`
	Password string `json:"password" binding:"required"`
}

func Register(c *gin.Context) {
	var req RegisterRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Validate phone format
	phoneRegex := regexp.MustCompile(`^1[3-9]\d{9}$`)
	if !phoneRegex.MatchString(req.Phone) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "手机号码格式不正确"})
		return
	}

	// Validate ID card format
	if len(req.IDCard) != 18 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "身份证号必须为18位"})
		return
	}

	db := config.GetDB()

	// Check if phone already exists
	var existingUser models.User
	if db.Where("phone = ?", req.Phone).First(&existingUser).Error == nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "该手机号已注册"})
		return
	}

	// Check if ID card already exists
	if db.Where("id_card = ?", req.IDCard).First(&existingUser).Error == nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "该身份证号已注册"})
		return
	}

	hash, err := utils.HashPassword(req.Password)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "密码加密失败"})
		return
	}

	user := models.User{
		Phone:        req.Phone,
		Name:         req.Name,
		IDCard:       req.IDCard,
		PasswordHash: hash,
		Status:       models.UserStatusPending,
		Role:         models.RoleUser,
	}

	if err := db.Create(&user).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "创建用户失败"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": "注册成功，请等待管理员审核",
	})
}

func Login(c *gin.Context) {
	var req LoginRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	db := config.GetDB()

	var user models.User
	if db.Where("phone = ?", req.Phone).First(&user).Error != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "手机号或密码错误"})
		return
	}

	if !utils.CheckPassword(req.Password, user.PasswordHash) {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "手机号或密码错误"})
		return
	}

	if user.Status == models.UserStatusPending {
		c.JSON(http.StatusForbidden, gin.H{"error": "账号正在审核中，请耐心等待"})
		return
	}

	if user.Status == models.UserStatusRejected {
		c.JSON(http.StatusForbidden, gin.H{"error": "账号审核未通过，请联系管理员"})
		return
	}

	token, err := utils.GenerateToken(user.ID, user.Role)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "生成 token 失败"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"token":   token,
		"user": gin.H{
			"id":     user.ID,
			"phone":  user.Phone,
			"name":   user.Name,
			"role":   user.Role,
			"status": user.Status,
		},
	})
}

func GetMe(c *gin.Context) {
	userID := c.GetUint("userID")

	db := config.GetDB()
	var user models.User
	if db.Select("id", "phone", "name", "role", "status", "created_at").First(&user, userID).Error != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "用户不存在"})
		return
	}

	c.JSON(http.StatusOK, user)
}
