package handlers

import (
	"encoding/json"
	"net/http"
	"strings"
	"time"

	"modelpower-backend/config"
	"modelpower-backend/monitor"
	"modelpower-backend/utils"

	"github.com/gin-gonic/gin"
	"github.com/gorilla/websocket"
)

func HandleMonitorWS(c *gin.Context) {
	token := c.Query("token")
	if token == "" {
		authHeader := c.GetHeader("Authorization")
		if strings.HasPrefix(authHeader, "Bearer ") {
			token = authHeader[7:]
		}
	}

	claims, err := utils.ParseToken(token)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "invalid token"})
		return
	}

	upgrader := websocket.Upgrader{
		CheckOrigin:     func(r *http.Request) bool { return true },
		ReadBufferSize:  1024,
		WriteBufferSize: 1024,
	}

	conn, err := upgrader.Upgrade(c.Writer, c.Request, nil)
	if err != nil {
		return
	}
	defer conn.Close()

	db := config.GetDB()
	if db == nil {
		_ = conn.WriteJSON(gin.H{"error": "database is not initialized"})
		return
	}

	var sshConfig struct {
		ID       uint
		Host     string
		Port     int
		Username string
		Password string
	}

	result := db.Raw("SELECT id, host, port, username, password FROM ssh_configs WHERE user_id = ? LIMIT 1", claims.UserID).Scan(&sshConfig)
	if result.Error != nil || sshConfig.ID == 0 {
		_ = conn.WriteJSON(gin.H{"error": "SSH config not found"})
		return
	}

	collector, err := monitor.NewSSHCollector(sshConfig.Host, sshConfig.Port, sshConfig.Username, sshConfig.Password)
	if err != nil {
		_ = conn.WriteJSON(gin.H{"error": err.Error()})
		return
	}
	defer collector.Close()

	if metrics, err := collector.Collect(); err == nil && metrics != nil {
		sendMetrics(conn, metrics)
	} else if err != nil {
		_ = conn.WriteJSON(gin.H{"error": err.Error(), "timestamp": time.Now().Unix()})
	}

	ticker := time.NewTicker(time.Second)
	defer ticker.Stop()

	done := make(chan struct{})
	go func() {
		defer close(done)
		for {
			_, _, err := conn.ReadMessage()
			if err != nil {
				return
			}
		}
	}()

	for {
		select {
		case <-ticker.C:
			metrics, err := collector.Collect()
			if err != nil {
				_ = conn.WriteJSON(gin.H{"error": err.Error(), "timestamp": time.Now().Unix()})
				continue
			}
			if metrics != nil {
				sendMetrics(conn, metrics)
			}
		case <-done:
			return
		}
	}
}

func sendMetrics(conn *websocket.Conn, metrics *monitor.SystemMetrics) {
	data, err := json.Marshal(metrics)
	if err != nil {
		return
	}
	_ = conn.WriteMessage(websocket.TextMessage, data)
}

func GetDBStatus() string {
	db := config.GetDB()
	if db == nil {
		return "not_initialized"
	}
	return "connected"
}
