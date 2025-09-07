# app/security.py

from datetime import datetime, timedelta, timezone
from typing import Optional
from fastapi import HTTPException, status
from jose import JWTError, jwt
from passlib.context import CryptContext
from pydantic import BaseModel
from app.config.config import settings
from cryptography.fernet import Fernet, InvalidToken
from .config.config import settings

# --- 密码处理 ---
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password: str) -> str:
    return pwd_context.hash(password)

# --- JWT 处理 ---
class TokenData(BaseModel):
    username: Optional[str] = None

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)
    return encoded_jwt

def decode_access_token(token: str) -> TokenData:
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        username: Optional[str] = payload.get("sub")
        if username is None:
            raise JWTError()
        return TokenData(username=username)
    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not validate credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
# --- (核心新增) AES 加密服务 ---

# 使用从配置中加载的主密钥初始化加密套件
# 确保在 settings 对象被完全加载后才初始化
try:
    cipher_suite = Fernet(settings.ENCRYPTION_KEY.encode())
except Exception as e:
    print(f"FATAL: Could not initialize encryption suite. Is ENCRYPTION_KEY set correctly in your .env file? Error: {e}")
    # 如果加密无法初始化，直接退出
    raise SystemExit("Encryption key is invalid or missing.") from e

def encrypt_data(data: str) -> str:
    """使用 Fernet 对字符串进行加密。"""
    if not cipher_suite or not data:
        return data # 如果加密未初始化或数据为空，返回原文
    
    encrypted_text = cipher_suite.encrypt(data.encode())
    return encrypted_text.decode()

def decrypt_data(token: str) -> str:
    """使用 Fernet 对加密后的字符串进行解密。"""
    if not cipher_suite or not token:
        return token
        
    try:
        decrypted_text = cipher_suite.decrypt(token.encode())
        return decrypted_text.decode()
    except InvalidToken:
        # 如果 token 无法解密（例如，它本身就是明文或格式错误），返回原文
        print(f"Warning: Could not decrypt token, returning original value. Token: {token[:10]}...")
        return token