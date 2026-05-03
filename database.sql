-- ============================================
-- Services Admin Panel - Database Schema
-- ============================================

CREATE DATABASE IF NOT EXISTS services_admin;
USE services_admin;

-- Services Table
CREATE TABLE IF NOT EXISTS services (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    image_url VARCHAR(500) DEFAULT NULL,
    category VARCHAR(100) NOT NULL,
    status ENUM('active', 'inactive') DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Admin Users Table (for authentication)
CREATE TABLE IF NOT EXISTS admin_users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(100) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    role ENUM('superadmin', 'admin', 'editor') DEFAULT 'admin',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Sessions Table
CREATE TABLE IF NOT EXISTS admin_sessions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    token VARCHAR(255) NOT NULL UNIQUE,
    expires_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES admin_users(id) ON DELETE CASCADE
);

-- ============================================
-- Seed Data
-- ============================================

-- Default admin user (password: Admin@123)
INSERT INTO admin_users (username, password, role) VALUES
('admin', '$2b$10$rQZ9uAVn9H1JzGpA5K3LXeKjNm2X4Y8ZvWqPsT1UoR7MhDcBfEgIa', 'superadmin');

-- Sample Services
INSERT INTO services (title, description, image_url, category, status) VALUES
('Web Development', 'Full-stack web development using modern technologies like React, Node.js, and cloud platforms.', 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=400', 'Technology', 'active'),
('Mobile App Development', 'Cross-platform mobile apps for iOS and Android using React Native and Flutter.', 'https://images.unsplash.com/photo-1512941937669-90a1b58e7e9c?w=400', 'Technology', 'active'),
('UI/UX Design', 'User-centered design solutions that combine aesthetics with functionality for better user experiences.', 'https://images.unsplash.com/photo-1561070791-2526d30994b5?w=400', 'Design', 'active'),
('Digital Marketing', 'SEO, social media management, and paid advertising campaigns to grow your online presence.', 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=400', 'Marketing', 'inactive'),
('Cloud Solutions', 'AWS, Azure, and GCP cloud infrastructure setup, migration, and management services.', 'https://images.unsplash.com/photo-1544197150-b99a580bb7a8?w=400', 'Technology', 'active');