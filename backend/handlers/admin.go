package handlers

import (
	"net/http"
	"strconv"

	"modelpower-backend/config"
	"modelpower-backend/models"

	"github.com/gin-gonic/gin"
)

type UpdateStatusRequest struct {
	Status string `json:"status" binding:"required,oneof=pending approved rejected"`
}

func GetUsers(c *gin.Context) {
	db := config.GetDB()
	var users []models.User
	db.Select("id", "phone", "name", "id_card", "status", "role", "created_at").Order("created_at desc").Find(&users)
	c.JSON(http.StatusOK, users)
}

func UpdateUserStatus(c *gin.Context) {
	idStr := c.Param("id")
	id, err := strconv.Atoi(idStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "无效的用户ID"})
		return
	}

	var req UpdateStatusRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	db := config.GetDB()
	result := db.Model(&models.User{}).Where("id = ?", id).Update("status", req.Status)
	if result.Error != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "更新失败"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"success": true, "message": "审核状态已更新"})
}

func GetStats(c *gin.Context) {
	db := config.GetDB()

	var total int64
	db.Model(&models.User{}).Count(&total)

	var pending int64
	db.Model(&models.User{}).Where("status = ?", models.UserStatusPending).Count(&pending)

	var approved int64
	db.Model(&models.User{}).Where("status = ?", models.UserStatusApproved).Count(&approved)

	var rejected int64
	db.Model(&models.User{}).Where("status = ?", models.UserStatusRejected).Count(&rejected)

	c.JSON(http.StatusOK, gin.H{
		"total":    total,
		"pending":  pending,
		"approved": approved,
		"rejected": rejected,
	})
}
