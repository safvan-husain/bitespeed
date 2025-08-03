CREATE TABLE IF NOT EXISTS Contact (
  id INT PRIMARY KEY AUTO_INCREMENT,
  phoneNumber VARCHAR(20),
  email VARCHAR(255),
  linkedId INT,
  linkPrecedence ENUM('primary', 'secondary') NOT NULL,
  createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deletedAt DATETIME NULL,
  INDEX idx_phone (phoneNumber),
  INDEX idx_email (email),
  INDEX idx_linked (linkedId),
  INDEX idx_precedence (linkPrecedence),
  INDEX idx_created (createdAt),
  INDEX idx_deleted (deletedAt)
); 