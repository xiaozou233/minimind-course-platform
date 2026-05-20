package handlers

import (
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"sync"
	"time"

	"modelpower-backend/config"
	"modelpower-backend/models"
	"modelpower-backend/utils"

	"github.com/gin-gonic/gin"
	"github.com/gorilla/websocket"
	"golang.org/x/crypto/ssh"
)

var wsUpgrader = websocket.Upgrader{
	CheckOrigin:     func(r *http.Request) bool { return true },
	ReadBufferSize:  4096,
	WriteBufferSize: 4096,
}

type WSMessage struct {
	Type    string `json:"type"`
	Content string `json:"content"`
	Cols    int    `json:"cols,omitempty"`
	Rows    int    `json:"rows,omitempty"`
}

func HandleWebSSH(c *gin.Context) {
	token := c.Query("token")
	claims, err := utils.ParseToken(token)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "invalid token"})
		return
	}

	conn, err := wsUpgrader.Upgrade(c.Writer, c.Request, nil)
	if err != nil {
		return
	}
	defer conn.Close()

	db := config.GetDB()
	var sshCfg models.SshConfig
	if db.Where("user_id = ?", claims.UserID).First(&sshCfg).Error != nil {
		sendWS(conn, "error", "SSH config not found. Save host, port, username and password first.")
		return
	}

	sendWS(conn, "system", fmt.Sprintf("Connecting to %s@%s:%d...", sshCfg.Username, sshCfg.Host, sshCfg.Port))
	proxySSH(conn, sshCfg)
}

func proxySSH(conn *websocket.Conn, sshCfg models.SshConfig) {
	authMethods := []ssh.AuthMethod{}
	if sshCfg.Password != "" {
		authMethods = append(authMethods, ssh.Password(sshCfg.Password))
	}

	clientConfig := &ssh.ClientConfig{
		User:            sshCfg.Username,
		Auth:            authMethods,
		HostKeyCallback: ssh.InsecureIgnoreHostKey(),
		Timeout:         15 * time.Second,
	}

	addr := fmt.Sprintf("%s:%d", sshCfg.Host, sshCfg.Port)
	sshClient, err := ssh.Dial("tcp", addr, clientConfig)
	if err != nil {
		sendWS(conn, "error", fmt.Sprintf("SSH connect failed: %v", err))
		return
	}
	defer sshClient.Close()

	session, err := sshClient.NewSession()
	if err != nil {
		sendWS(conn, "error", fmt.Sprintf("SSH session failed: %v", err))
		return
	}
	defer session.Close()

	stdin, err := session.StdinPipe()
	if err != nil {
		sendWS(conn, "error", fmt.Sprintf("SSH stdin failed: %v", err))
		return
	}

	stdout, err := session.StdoutPipe()
	if err != nil {
		sendWS(conn, "error", fmt.Sprintf("SSH stdout failed: %v", err))
		return
	}

	stderr, err := session.StderrPipe()
	if err != nil {
		sendWS(conn, "error", fmt.Sprintf("SSH stderr failed: %v", err))
		return
	}

	if err := session.RequestPty("xterm-256color", 40, 120, ssh.TerminalModes{
		ssh.ECHO:          1,
		ssh.TTY_OP_ISPEED: 14400,
		ssh.TTY_OP_OSPEED: 14400,
	}); err != nil {
		sendWS(conn, "error", fmt.Sprintf("SSH pty failed: %v", err))
		return
	}

	if err := session.Shell(); err != nil {
		sendWS(conn, "error", fmt.Sprintf("SSH shell failed: %v", err))
		return
	}

	sendWS(conn, "system", "SSH connected.")

	done := make(chan struct{})
	var closeDone sync.Once
	go streamSSHOutput(conn, stdout, "output", done, &closeDone)
	go streamSSHOutput(conn, stderr, "error", done, &closeDone)

	incoming := make(chan WSMessage, 16)
	wsDone := make(chan struct{})
	go readWSInput(conn, incoming, wsDone)

	for {
		select {
		case <-done:
			return
		case <-wsDone:
			return
		case msg := <-incoming:
			switch msg.Type {
			case "data":
				if _, err := io.WriteString(stdin, msg.Content); err != nil {
					sendWS(conn, "error", fmt.Sprintf("SSH write failed: %v", err))
					return
				}
			case "input":
				if _, err := io.WriteString(stdin, msg.Content+"\n"); err != nil {
					sendWS(conn, "error", fmt.Sprintf("SSH write failed: %v", err))
					return
				}
			case "resize":
				if msg.Rows > 0 && msg.Cols > 0 {
					_ = session.WindowChange(msg.Rows, msg.Cols)
				}
			}
		}
	}
}

func readWSInput(conn *websocket.Conn, incoming chan<- WSMessage, done chan<- struct{}) {
	defer close(done)
	for {
		_, data, err := conn.ReadMessage()
		if err != nil {
			return
		}

		var msg WSMessage
		if err := json.Unmarshal(data, &msg); err != nil {
			continue
		}
		incoming <- msg
	}
}

func streamSSHOutput(conn *websocket.Conn, reader io.Reader, msgType string, done chan<- struct{}, closeDone *sync.Once) {
	buf := make([]byte, 4096)
	for {
		n, err := reader.Read(buf)
		if n > 0 {
			sendWS(conn, msgType, string(buf[:n]))
		}
		if err != nil {
			closeDone.Do(func() { close(done) })
			return
		}
	}
}

var wsWriteMu sync.Mutex

func sendWS(conn *websocket.Conn, msgType, content string) {
	msg := WSMessage{Type: msgType, Content: content}
	data, _ := json.Marshal(msg)
	wsWriteMu.Lock()
	defer wsWriteMu.Unlock()
	_ = conn.WriteMessage(websocket.TextMessage, data)
}
