package main

import (
	"fmt"
	"net/http"
	"os"
	"strings"

	"modelpower-backend/config"
	"modelpower-backend/handlers"
	"modelpower-backend/middleware"
	"modelpower-backend/models"
	"modelpower-backend/utils"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

func main() {
	db, err := config.InitDB()
	if err != nil {
		fmt.Println("Database init failed:", err)
		os.Exit(1)
	}

	db.AutoMigrate(&models.User{}, &models.SshConfig{})
	seedAdmin(db)

	r := gin.Default()

	r.Use(cors.New(cors.Config{
		AllowOrigins:     allowedOrigins(),
		AllowMethods:     []string{"GET", "POST", "PUT", "DELETE", "OPTIONS"},
		AllowHeaders:     []string{"Origin", "Content-Type", "Accept", "Authorization"},
		ExposeHeaders:    []string{"Content-Length"},
		AllowCredentials: true,
	}))

	// API routes
	r.POST("/api/auth/register", handlers.Register)
	r.POST("/api/auth/login", handlers.Login)
	r.POST("/api/assistant/chat", handlers.AssistantChat)

	api := r.Group("/api")
	api.Use(middleware.AuthRequired())
	{
		api.GET("/auth/me", handlers.GetMe)
		api.GET("/ssh/config", handlers.GetSshConfig)
		api.POST("/ssh/config", handlers.SaveSshConfig)
		api.DELETE("/ssh/config", handlers.DeleteSshConfig)
	}

	admin := api.Group("/admin")
	admin.Use(middleware.AdminRequired())
	{
		admin.GET("/users", handlers.GetUsers)
		admin.PUT("/users/:id/status", handlers.UpdateUserStatus)
		admin.GET("/stats", handlers.GetStats)
	}

	// WebSocket
	r.GET("/ws/ssh", handlers.HandleWebSSH)
	r.GET("/ws/monitor", handlers.HandleMonitorWS)

	// Monitor WebSocket uses SSH to connect to student's server
	// No local init needed - SSH connection is established per-client

	// Static files - serve from dist directory
	r.StaticFS("/assets", http.Dir("./dist/assets"))
	r.GET("/", func(c *gin.Context) {
		c.File("./dist/index.html")
	})

	port := os.Getenv("PORT")
	if port == "" {
		port = "9876"
	}
	fmt.Println("Server running on port", port)
	r.Run(":" + port)
}

func allowedOrigins() []string {
	origins := []string{
		"http://localhost:5173",
		"http://localhost:3000",
		"http://localhost:3001",
		"http://127.0.0.1:5173",
		"http://127.0.0.1:3000",
		"http://127.0.0.1:3001",
		"https://YOUR_FRONTEND_DOMAIN",
	}

	if frontendOrigin := strings.TrimSpace(os.Getenv("FRONTEND_ORIGIN")); frontendOrigin != "" {
		origins = append(origins, frontendOrigin)
	}

	for _, origin := range strings.Split(os.Getenv("CORS_ORIGINS"), ",") {
		if trimmed := strings.TrimSpace(origin); trimmed != "" {
			origins = append(origins, trimmed)
		}
	}

	seen := make(map[string]bool, len(origins))
	unique := make([]string, 0, len(origins))
	for _, origin := range origins {
		if !seen[origin] {
			seen[origin] = true
			unique = append(unique, origin)
		}
	}
	return unique
}

func seedAdmin(db *gorm.DB) {
	var count int64
	db.Model(&models.User{}).Where("role = ?", models.RoleAdmin).Count(&count)
	if count == 0 {
		hash, _ := utils.HashPassword("admin123")
		db.Create(&models.User{
			Phone:        "13800000000",
			Name:         "管理员",
			IDCard:       "110101199001011000",
			PasswordHash: hash,
			Status:       models.UserStatusApproved,
			Role:         models.RoleAdmin,
		})
		fmt.Println("Default admin: phone=13800000000, password=admin123")
	}
}
