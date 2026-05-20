package models

import (
	"time"

	"gorm.io/gorm"
)

const (
	UserStatusPending  = "pending"
	UserStatusApproved = "approved"
	UserStatusRejected = "rejected"

	RoleUser  = "user"
	RoleAdmin = "admin"
)

type User struct {
	ID           uint           `json:"id" gorm:"primaryKey"`
	Phone        string         `json:"phone" gorm:"uniqueIndex;size:20;not null"`
	Name         string         `json:"name" gorm:"size:100;not null"`
	IDCard       string         `json:"id_card" gorm:"uniqueIndex;size:18;not null"`
	PasswordHash string         `json:"-" gorm:"size:255;not null"`
	Status       string         `json:"status" gorm:"default:pending"`
	Role         string         `json:"role" gorm:"default:user"`
	CreatedAt    time.Time      `json:"created_at"`
	UpdatedAt    time.Time      `json:"updated_at"`
	DeletedAt    gorm.DeletedAt `json:"-" gorm:"index"`
}

type SshConfig struct {
	ID        uint      `json:"id" gorm:"primaryKey"`
	UserID    uint      `json:"user_id" gorm:"index;not null"`
	Host      string    `json:"host" gorm:"size:255;not null"`
	Port      int       `json:"port" gorm:"default:22"`
	Username  string    `json:"username" gorm:"size:255;not null"`
	Password  string    `json:"password,omitempty" gorm:"size:255"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}
