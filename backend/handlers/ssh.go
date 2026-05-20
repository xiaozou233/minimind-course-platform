package handlers

import (
	"net/http"

	"modelpower-backend/config"
	"modelpower-backend/models"

	"github.com/gin-gonic/gin"
)

type SshConfigRequest struct {
	Host     string `json:"host" binding:"required"`
	Port     int    `json:"port"`
	Username string `json:"username" binding:"required"`
	Password string `json:"password"`
}

func GetSshConfig(c *gin.Context) {
	userID := c.GetUint("userID")

	db := config.GetDB()
	var config models.SshConfig
	if db.Where("user_id = ?", userID).First(&config).Error != nil {
		c.JSON(http.StatusOK, nil)
		return
	}

	config.Password = ""
	c.JSON(http.StatusOK, config)
}

func SaveSshConfig(c *gin.Context) {
	userID := c.GetUint("userID")

	var req SshConfigRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if req.Port == 0 {
		req.Port = 22
	}

	db := config.GetDB()

	var existing models.SshConfig
	result := db.Where("user_id = ?", userID).First(&existing)

	if result.Error == nil {
		// Update
		existing.Host = req.Host
		existing.Port = req.Port
		existing.Username = req.Username
		if req.Password != "" {
			existing.Password = req.Password
		}
		db.Save(&existing)
		c.JSON(http.StatusOK, gin.H{"success": true, "message": "配置已更新"})
	} else {
		// Create
		newConfig := models.SshConfig{
			UserID:   userID,
			Host:     req.Host,
			Port:     req.Port,
			Username: req.Username,
			Password: req.Password,
		}
		db.Create(&newConfig)
		c.JSON(http.StatusOK, gin.H{"success": true, "message": "配置已保存"})
	}
}

func DeleteSshConfig(c *gin.Context) {
	userID := c.GetUint("userID")

	db := config.GetDB()
	db.Where("user_id = ?", userID).Delete(&models.SshConfig{})

	c.JSON(http.StatusOK, gin.H{"success": true, "message": "配置已删除"})
}
