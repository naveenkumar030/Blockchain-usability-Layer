import asyncio
import random
import urllib.request
import json
import time
from typing import List, Optional
from fastapi import FastAPI, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import hashlib
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from pymongo import MongoClient
from pymongo.errors import ConnectionFailure, OperationFailure

# Configuration
FREE_CRYPTO_API_KEY = "vkxrja4w5h0pqcusou3s"
MONGO_URI = "mongodb+srv://bodduabhishek08_db_user:W8jc5PoeN5S4Tiq3@cluster0.6ohhfzh.mongodb.net/?appName=Cluster0"

# SMTP Mail Settings
SMTP_SERVER = "smtp.gmail.com"
SMTP_PORT = 587
SMTP_USER = "mruhevents@gmail.com"
SMTP_PASS = "wjvr shpb furb szjy"

# Initialize MongoDB Connection with 5s timeout to prevent thread blocks
db_client = None
mongo_users_collection = None
is_mongo_connected = False

try:
    # Use serverSelectionTimeoutMS=5000 and bypass TLS verification to resolve TLS handshake alerts
    db_client = MongoClient(MONGO_URI, serverSelectionTimeoutMS=5000, tlsAllowInvalidCertificates=True)
    # Test connection
    db_client.admin.command('ping')
    db_name = "nexus_protocol"
    mongo_users_collection = db_client[db_name]["users"]
    is_mongo_connected = True
    print("[OK] Connected to MongoDB Atlas successfully!")
except Exception as e:
    print(f"[WARNING] MongoDB Atlas Connection Failed: {e}. Falling back to In-Memory User Database.")
    is_mongo_connected = False

# Backup in-memory users collection if MongoDB is disconnected
in_memory_users = []

app = FastAPI(title="Nexus Protocol Admin API", version="1.0.0")

# Enable CORS for frontend cross-origin requests
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# -----------------
# DATA MODELS
# -----------------
class TransactionRequest(BaseModel):
    method: str
    application: str
    payload: str
    status: str

class TransferRequest(BaseModel):
    from_wallet: str
    to_wallet: str
    custom_to_address: Optional[str] = None
    asset: str
    amount: float

class WalletProvisionRequest(BaseModel):
    label: str
    initial_eth: float

class IPRequest(BaseModel):
    ip: str

class PolicyRequest(BaseModel):
    policy: str

class FirewallRequest(BaseModel):
    enabled: bool

class RegisterRequest(BaseModel):
    name: str
    email: str
    password: str

class LoginRequest(BaseModel):
    email: str
    password: str

class OTPVerifyRequest(BaseModel):
    email: str
    otp: str


# -----------------
# DATABASE (IN-MEMORY STATE)
# -----------------
db = {
    "metrics": {
        "total_users": 1284592,
        "active_wallets": 42910,
        "sponsored_gas": 1492021.0,
    },
    "health": {
        "latency": 24,
        "nodes": 9,
        "load": 84,
        "firewall_active": True,
    },
    "security": {
        "score": 85,
        "multisig": "2-of-3",
        "whitelist_ips": ["192.168.1.1", "10.0.0.4", "192.168.12.84"],
        "audit_logs": [
            {"id": 1, "event": "Brute-force RPC login attempt rate-limited", "ip": "185.220.101.4", "severity": "Critical", "time": "10m ago"},
            {"id": 2, "event": "Multi-sig consensus threshold changed to 2-of-3", "ip": "10.0.0.4", "severity": "Warning", "time": "1h ago"},
            {"id": 3, "event": "New IP address whitelisted (192.168.12.84)", "ip": "192.168.12.84", "severity": "Info", "time": "2h ago"},
            {"id": 4, "event": "Automated threat firewall rotated API secrets", "ip": "System", "severity": "Info", "time": "5h ago"},
            {"id": 5, "event": "Unauthorized contract deployment signature blocked", "ip": "45.89.20.11", "severity": "Critical", "time": "1d ago"},
        ]
    },
    "assets": [
        {"id": "ETH", "name": "Ethereum", "symbol": "ETH", "price": 2450.12, "change24h": 3.2, "recommendation": "Strong Buy"},
        {"id": "SOL", "name": "Solana", "symbol": "SOL", "price": 104.85, "change24h": 8.5, "recommendation": "Strong Buy"},
        {"id": "MATIC", "name": "Polygon", "symbol": "MATIC", "price": 0.824, "change24h": 0.1, "recommendation": "Hold"},
        {"id": "BTC", "name": "Bitcoin", "symbol": "BTC", "price": 58940.00, "change24h": -1.2, "recommendation": "Buy"},
        {"id": "AVAX", "name": "Avalanche", "symbol": "AVAX", "price": 34.20, "change24h": -2.4, "recommendation": "Hold"},
    ],
    "wallets": [
        {"id": "treasury", "label": "Main Treasury Vault", "address": "0x71C4B4E5E13145c2B2a4e40FdF4C5C392b95Fd32", "balances": {"ETH": 1429.50, "USDC": 4902010.00, "USDT": 1280000.00}},
        {"id": "gas", "label": "Gas Paymaster Tank", "address": "0x42f0bb19d2bc1fcd890bb0a77ea192e1041ab32d", "balances": {"ETH": 84.20, "USDC": 150000.00, "USDT": 0.00}},
        {"id": "hotwallet", "label": "Operational Hotwallet", "address": "0x9c2dbb091f09bb01e127907fdb7b3f3b95f22e84", "balances": {"ETH": 12.50, "USDC": 25000.00, "USDT": 5000.00}},
    ],
    "logs": [
        {"id": "1", "method": "eth_sendUserOperation", "requestId": "0x72...1a9e", "application": "FintechX App", "status": "Completed", "payload": "0.042 ETH Gas", "time": "2 mins ago"},
        {"id": "2", "method": "eth_estimateUserOperationGas", "requestId": "0x33...8c2d", "application": "Nexus Wallet SDK", "status": "Completed", "payload": "12.8 Gwei", "time": "5 mins ago"},
        {"id": "3", "method": "eth_getUserOperationReceipt", "requestId": "0xfa...bb01", "application": "Yield Protocol Admin", "status": "Pending", "payload": "Waiting for L1", "time": "8 mins ago"},
        {"id": "4", "method": "eth_sendUserOperation", "requestId": "0x19...22ef", "application": "FintechX App", "status": "Failed", "payload": "Insufficient Sponsor Bal.", "time": "12 mins ago"},
    ],
    "ledger": [
        {"id": "1", "hash": "0xef42d2a988ab291f09bb0a77ea192e1041ab32d", "type": "Transfer", "asset": "ETH", "amount": 10.0, "from": "Main Treasury Vault", "to": "Gas Paymaster Tank", "status": "Completed", "gas": 0.0012, "time": "3 mins ago"},
        {"id": "2", "hash": "0xab91849f21cfee84bb19d2bc1fcd890bb0a77ea1", "type": "Contract Deploy", "asset": "NexusMarketPlace", "amount": 0, "from": "Operational Hotwallet", "to": "0x8F572b19d2...d232", "status": "Completed", "gas": 0.0425, "time": "1 hour ago"},
        {"id": "3", "hash": "0xcd7611ab99ee02bc1fcd890bb0a77ea192e1041a", "type": "Transfer", "asset": "USDC", "amount": 250000.0, "from": "Main Treasury Vault", "to": "0x8849bb19d2...2e12", "status": "Completed", "gas": 0.0024, "time": "4 hours ago"},
        {"id": "4", "hash": "0x0f42da91a82ea21fcd890bb0a77ea192e1041ab3", "type": "Gas Sponsor", "asset": "ETH", "amount": 0.42, "from": "Gas Paymaster Tank", "to": "Bundler Network", "status": "Pending", "gas": 0.0041, "time": "10 mins ago"},
        {"id": "5", "hash": "0xdf44d2849f2b3f3b95f22e84ea21fcd890bb0a77", "type": "Contract Deploy", "asset": "Smart Wallet Proxy", "amount": 0, "from": "Nexus Wallet SDK", "to": "0x42f0bb19d2...77ea", "status": "Failed", "gas": 0.0150, "time": "12 hours ago", "error": "Reverted: Out of Gas"},
    ]
}

# Recalculate security score dynamically based on states
def update_security_score():
    base = 65
    if db["health"]["firewall_active"]:
        base += 15
    if db["security"]["multisig"] == "3-of-5":
        base += 10
    elif db["security"]["multisig"] == "4-of-7":
        base += 15
    if len(db["security"]["whitelist_ips"]) >= 3:
        base += 10
    db["security"]["score"] = min(base, 100)

# -----------------
# ENDPOINTS
# -----------------

@app.get("/")
def read_root():
    return {
        "message": "Welcome to the Nexus Protocol Enterprise Admin API",
        "version": "1.0.0",
        "documentation": "/docs",
        "endpoints": {
            "metrics": "/api/metrics",
            "health": "/api/health",
            "logs": "/api/logs",
            "wallets": "/api/wallets",
            "ledger": "/api/ledger",
            "security": "/api/security"
        }
    }


# -----------------
# AUTHENTICATION ENDPOINTS
# -----------------

def hash_password(password: str) -> str:
    return hashlib.sha256(password.encode()).hexdigest()

def send_welcome_email(user_email: str, user_name: str):
    """Sends a premium styled welcome email via Gmail SMTP using provided app credentials."""
    try:
        msg = MIMEMultipart("alternative")
        msg["Subject"] = "Welcome to Nexus Protocol | Enterprise Dashboard"
        msg["From"] = SMTP_USER
        msg["To"] = user_email

        html = f"""
        <html>
          <body style="font-family: 'Inter', sans-serif; background-color: #F8FAFC; color: #0b1c30; padding: 24px;">
            <div style="max-width: 600px; margin: 0 auto; background: #ffffff; border: 1px solid #E5E7EB; border-radius: 12px; padding: 32px; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);">
              <h2 style="color: #3525cd; font-size: 24px; font-weight: 700; margin-bottom: 16px;">Welcome, {user_name}!</h2>
              <p style="font-size: 16px; line-height: 24px; color: #464555; margin-bottom: 24px;">
                Your account on the <strong>Nexus Protocol Enterprise Web3 portal</strong> has been successfully provisioned. You now have full access to bundler nodes, telemetry analytics, and multi-sig wallet controls.
              </p>
              <div style="background-color: #eff4ff; border-left: 4px solid #3525cd; padding: 16px; border-radius: 8px; margin-bottom: 24px;">
                <p style="font-size: 14px; margin: 0; color: #3323cc; font-weight: 600;">Registered Email:</p>
                <code style="font-size: 14px; font-weight: bold; color: #0b1c30;">{user_email}</code>
              </div>
              <p style="font-size: 14px; line-height: 20px; color: #777587;">
                If you did not authorize this registration, please contact your security officer or ignore this mail.
              </p>
              <hr style="border: 0; border-top: 1px solid #E5E7EB; margin: 24px 0;" />
              <p style="font-size: 12px; text-align: center; color: #777587;">
                Nexus Protocol © 2026 Enterprise Web3 Infrastructure portal.
              </p>
            </div>
          </body>
        </html>
        """
        msg.attach(MIMEText(html, "html"))

        # Setup SMTP Connection
        server = smtplib.SMTP(SMTP_SERVER, SMTP_PORT)
        server.starttls()
        server.login(SMTP_USER, SMTP_PASS)
        server.sendmail(SMTP_USER, user_email, msg.as_string())
        server.quit()
        print(f"[OK] Successfully dispatched welcome email to {user_email}")
    except Exception as e:
        print(f"[WARNING] Email Dispatch Error: {e}")

@app.post("/api/auth/register")
def register_user(req: RegisterRequest, background_tasks: BackgroundTasks):
    email_clean = req.email.strip().lower()
    hashed = hash_password(req.password)
    
    # 1. Check duplicate emails in MongoDB or In-Memory fallback
    user_exists = False
    if is_mongo_connected:
        try:
            existing = mongo_users_collection.find_one({"email": email_clean})
            user_exists = existing is not None
        except Exception as e:
            print(f"MongoDB read error: {e}, checking in-memory backup")
            user_exists = any(u["email"] == email_clean for u in in_memory_users)
    else:
        user_exists = any(u["email"] == email_clean for u in in_memory_users)

    if user_exists:
        raise HTTPException(status_code=400, detail="Account with this email already exists")

    # 2. Insert User
    new_user = {
        "name": req.name,
        "email": email_clean,
        "password_hash": hashed
    }

    if is_mongo_connected:
        try:
            mongo_users_collection.insert_one(new_user)
        except Exception as e:
            print(f"MongoDB write error: {e}, storing in-memory backup")
            in_memory_users.append(new_user)
    else:
        in_memory_users.append(new_user)

    # 3. Trigger Welcome Email dispatch in background task to avoid blocking HTTP response
    background_tasks.add_task(send_welcome_email, email_clean, req.name)

    return {
        "status": "success",
        "user": {
            "name": req.name,
            "email": email_clean
        }
    }

def send_otp_email(user_email: str, otp_code: str):
    """Sends a 2FA OTP code verification mail using Gmail SMTP."""
    try:
        msg = MIMEMultipart("alternative")
        msg["Subject"] = f"Verification Code: {otp_code} | Nexus Protocol"
        msg["From"] = SMTP_USER
        msg["To"] = user_email

        html = f"""
        <html>
          <body style="font-family: 'Inter', sans-serif; background-color: #F8FAFC; color: #0b1c30; padding: 24px;">
            <div style="max-width: 500px; margin: 0 auto; background: #ffffff; border: 1px solid #E5E7EB; border-radius: 12px; padding: 32px; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);">
              <h2 style="color: #3525cd; font-size: 22px; font-weight: 700; margin-bottom: 16px; text-align: center;">One-Time Password (OTP)</h2>
              <p style="font-size: 15px; line-height: 22px; color: #464555; text-align: center; margin-bottom: 24px;">
                Use the verification code below to authorize your sign-in session for the Nexus Protocol dashboard.
              </p>
              <div style="background-color: #f1f5f9; padding: 20px; border-radius: 8px; text-align: center; margin-bottom: 24px; letter-spacing: 6px;">
                <span style="font-size: 32px; font-weight: 800; color: #3525cd; font-family: monospace;">{otp_code}</span>
              </div>
              <p style="font-size: 13px; text-align: center; color: #777587; margin-bottom: 0;">
                This verification code is valid for <strong>5 minutes</strong>. If you did not request this code, please secure your account immediately.
              </p>
              <hr style="border: 0; border-top: 1px solid #E5E7EB; margin: 24px 0;" />
              <p style="font-size: 11px; text-align: center; color: #777587;">
                Nexus Protocol Security Authentication.
              </p>
            </div>
          </body>
        </html>
        """
        msg.attach(MIMEText(html, "html"))

        server = smtplib.SMTP(SMTP_SERVER, SMTP_PORT)
        server.starttls()
        server.login(SMTP_USER, SMTP_PASS)
        server.sendmail(SMTP_USER, user_email, msg.as_string())
        server.quit()
        print(f"[OK] Successfully dispatched OTP verification email to {user_email}")
    except Exception as e:
        print(f"[WARNING] OTP Dispatch Error: {e}")

@app.post("/api/auth/login")
def login_user(req: LoginRequest, background_tasks: BackgroundTasks):
    email_clean = req.email.strip().lower()
    hashed = hash_password(req.password)
    
    user = None
    if is_mongo_connected:
        try:
            user = mongo_users_collection.find_one({"email": email_clean, "password_hash": hashed})
        except Exception as e:
            print(f"MongoDB read error: {e}, checking in-memory backup")
            user = next((u for u in in_memory_users if u["email"] == email_clean and u["password_hash"] == hashed), None)
    else:
        user = next((u for u in in_memory_users if u["email"] == email_clean and u["password_hash"] == hashed), None)

    if not user:
        raise HTTPException(status_code=401, detail="Invalid email or password credential")

    # Generate 6-digit OTP code
    otp = f"{random.randint(100000, 999999)}"
    expiry = time.time() + 300  # valid for 5 mins
    
    if is_mongo_connected:
        try:
            mongo_users_collection.update_one(
                {"email": email_clean},
                {"$set": {"otp": otp, "otp_expires": expiry}}
            )
        except Exception as e:
            print(f"MongoDB write error: {e}, updating in-memory fallback")
            for u in in_memory_users:
                if u["email"] == email_clean:
                    u["otp"] = otp
                    u["otp_expires"] = expiry
    else:
        for u in in_memory_users:
            if u["email"] == email_clean:
                u["otp"] = otp
                u["otp_expires"] = expiry

    # Send verification email in background
    background_tasks.add_task(send_otp_email, email_clean, otp)
    # print(f"[TESTING_OTP] Generated OTP code is: {otp} for email: {email_clean}")

    return {
        "status": "otp_required",
        "email": email_clean
    }

@app.post("/api/auth/verify-otp")
def verify_otp(req: OTPVerifyRequest):
    email_clean = req.email.strip().lower()
    user = None
    if is_mongo_connected:
        try:
            user = mongo_users_collection.find_one({"email": email_clean})
        except Exception as e:
            print(f"MongoDB read error: {e}, checking in-memory backup")
            user = next((u for u in in_memory_users if u["email"] == email_clean), None)
    else:
        user = next((u for u in in_memory_users if u["email"] == email_clean), None)

    if not user:
        raise HTTPException(status_code=404, detail="User account not found")

    saved_otp = user.get("otp")
    otp_expires = user.get("otp_expires")

    if not saved_otp or not otp_expires or time.time() > otp_expires:
        raise HTTPException(status_code=400, detail="Verification code has expired. Please request a new one.")

    if saved_otp != req.otp.strip():
        raise HTTPException(status_code=400, detail="Invalid verification code. Please try again.")

    # Clear OTP code after successful verification to prevent reuse
    if is_mongo_connected:
        try:
            mongo_users_collection.update_one(
                {"email": email_clean},
                {"$unset": {"otp": "", "otp_expires": ""}}
            )
        except Exception as e:
            print(f"MongoDB write error: {e}")
    else:
        if "otp" in user:
            del user["otp"]
        if "otp_expires" in user:
            del user["otp_expires"]

    return {
        "status": "success",
        "user": {
            "name": user["name"],
            "email": user["email"]
        }
    }



@app.get("/api/metrics")
def get_metrics():
    return db["metrics"]

@app.get("/api/health")
def get_health():
    return db["health"]

@app.get("/api/assets")
def get_assets():
    return db["assets"]

@app.get("/api/logs")
def get_logs():
    return db["logs"]

@app.post("/api/logs")
def create_log(tx: TransactionRequest):
    random_hex = "0x" + "".join(random.choices("0123456789abcdef", k=4)) + "..." + "".join(random.choices("0123456789abcdef", k=4))
    new_log = {
        "id": str(random.random()),
        "method": tx.method,
        "requestId": random_hex,
        "application": tx.application,
        "status": tx.status,
        "payload": tx.payload,
        "time": "Just now"
    }
    db["logs"].insert(0, new_log)
    
    # Also add gas sponsor to ledger
    random_hash = "0x" + "".join(random.choices("0123456789abcdef", k=40))
    new_tx = {
        "id": str(random.random()),
        "hash": random_hash,
        "type": "Gas Sponsor",
        "asset": "ETH",
        "amount": 0.05,
        "from": tx.application,
        "to": "Bundler Network",
        "status": tx.status,
        "gas": 0.0015,
        "time": "Just now"
    }
    db["ledger"].insert(0, new_tx)
    return new_log

@app.put("/api/logs/{log_id}/speedup")
def speed_up_log(log_id: str):
    for log in db["logs"]:
        if log["id"] == log_id:
            log["status"] = "Completed"
            log["payload"] = f"{log['payload']} (Speeded Up - Gas Paid: 85 Gwei)"
            log["time"] = "Just now"
            
            # Find and update counterpart ledger item if exists
            for tx in db["ledger"]:
                if tx["from"] == log["application"] and tx["status"] == "Pending":
                    tx["status"] = "Completed"
                    tx["gas"] = 0.0035
                    tx["time"] = "Just now"
            return log
    raise HTTPException(status_code=404, detail="Log not found")

@app.put("/api/logs/{log_id}/cancel")
def cancel_log(log_id: str):
    for log in db["logs"]:
        if log["id"] == log_id:
            log["status"] = "Failed"
            log["payload"] = "Cancelled by administrator override"
            log["time"] = "Just now"
            
            for tx in db["ledger"]:
                if tx["from"] == log["application"] and tx["status"] == "Pending":
                    tx["status"] = "Failed"
                    tx["error"] = "Cancelled by admin"
                    tx["time"] = "Just now"
            return log
    raise HTTPException(status_code=404, detail="Log not found")

@app.get("/api/wallets")
def get_wallets():
    return db["wallets"]

@app.post("/api/wallets")
def provision_wallet(req: WalletProvisionRequest):
    random_address = "0x" + "".join(random.choices("0123456789abcdef", k=40))
    wallet_id = req.label.lower().replace(" ", "_")
    new_wallet = {
        "id": wallet_id,
        "label": req.label,
        "address": random_address,
        "balances": {"ETH": req.initial_eth, "USDC": 0.00, "USDT": 0.00}
    }
    db["wallets"].append(new_wallet)
    
    # Audit log
    new_audit = {
        "id": int(random.random() * 10000),
        "event": f"Provision Multi-Sig Vault: \"{req.label}\"",
        "ip": "System",
        "severity": "Info",
        "time": "Just now"
    }
    db["security"]["audit_logs"].insert(0, new_audit)
    
    # Ledger
    new_tx = {
        "id": str(random.random()),
        "hash": random_address,
        "type": "Contract Deploy",
        "asset": "Smart Wallet Proxy",
        "amount": 0,
        "from": "Nexus Wallet SDK",
        "to": random_address[:10] + "...",
        "status": "Completed",
        "gas": 0.042,
        "time": "Just now"
    }
    db["ledger"].insert(0, new_tx)
    return new_wallet

@app.post("/api/wallets/transfer")
def transfer_assets(req: TransferRequest):
    source_wallet = None
    dest_wallet = None
    
    for w in db["wallets"]:
        if w["id"] == req.from_wallet:
            source_wallet = w
        if not req.custom_to_address and w["id"] == req.to_wallet:
            dest_wallet = w
            
    if not source_wallet:
        raise HTTPException(status_code=404, detail="Source wallet not found")
        
    if source_wallet["balances"].get(req.asset, 0) < req.amount:
        raise HTTPException(status_code=400, detail="Insufficient asset balance")
        
    # Process Balances
    source_wallet["balances"][req.asset] = round(source_wallet["balances"][req.asset] - req.amount, 4)
    if dest_wallet:
        dest_wallet["balances"][req.asset] = round(dest_wallet["balances"][req.asset] + req.amount, 4)
        
    # Save ledger
    dest_label = req.custom_to_address if req.custom_to_address else dest_wallet["label"]
    random_hash = "0x" + "".join(random.choices("0123456789abcdef", k=40))
    
    new_tx = {
        "id": str(random.random()),
        "hash": random_hash,
        "type": "Transfer",
        "asset": req.asset,
        "amount": req.amount,
        "from": source_wallet["label"],
        "to": dest_label,
        "status": "Completed",
        "gas": 0.0018,
        "time": "Just now"
    }
    db["ledger"].insert(0, new_tx)
    
    # Infrolog
    new_log = {
        "id": str(random.random()),
        "method": "eth_sendUserOperation",
        "requestId": random_hash[:8] + "..." + random_hash[-6:],
        "application": source_wallet["label"],
        "status": "Completed",
        "payload": f"Transfer {req.amount} {req.asset} to {dest_label}",
        "time": "Just now"
    }
    db["logs"].insert(0, new_log)
    return {"status": "success"}

@app.get("/api/ledger")
def get_ledger():
    return db["ledger"]

@app.get("/api/security")
def get_security():
    update_security_score()
    return db["security"]

@app.post("/api/security/ip")
def add_whitelist_ip(req: IPRequest):
    if req.ip in db["security"]["whitelist_ips"]:
        return {"status": "already_exists"}
    db["security"]["whitelist_ips"].append(req.ip)
    
    new_log = {
        "id": int(random.random() * 10000),
        "event": f"Admin whitelisted IP address {req.ip}",
        "ip": req.ip,
        "severity": "Info",
        "time": "Just now"
    }
    db["security"]["audit_logs"].insert(0, new_log)
    update_security_score()
    return {"status": "success"}

@app.delete("/api/security/ip/{ip_addr}")
def remove_whitelist_ip(ip_addr: str):
    if ip_addr in db["security"]["whitelist_ips"]:
        db["security"]["whitelist_ips"].remove(ip_addr)
        new_log = {
            "id": int(random.random() * 10000),
            "event": f"Admin removed whitelisted IP address {ip_addr}",
            "ip": ip_addr,
            "severity": "Warning",
            "time": "Just now"
        }
        db["security"]["audit_logs"].insert(0, new_log)
        update_security_score()
        return {"status": "success"}
    raise HTTPException(status_code=404, detail="IP not whitelisted")

@app.put("/api/security/firewall")
def toggle_firewall(req: FirewallRequest):
    db["health"]["firewall_active"] = req.enabled
    new_log = {
        "id": int(random.random() * 10000),
        "event": f"Automated threat detection firewall was {'ENABLED' if req.enabled else 'DISABLED'}",
        "ip": "System",
        "severity": "Info" if req.enabled else "Critical",
        "time": "Just now"
    }
    db["security"]["audit_logs"].insert(0, new_log)
    update_security_score()
    return {"status": "success"}

@app.put("/api/security/multisig")
def update_multisig(req: PolicyRequest):
    db["security"]["multisig"] = req.policy
    new_log = {
        "id": int(random.random() * 10000),
        "event": f"Multi-sig consensus threshold changed to {req.policy}",
        "ip": "System",
        "severity": "Warning",
        "time": "Just now"
    }
    db["security"]["audit_logs"].insert(0, new_log)
    update_security_score()
    return {"status": "success"}

# -----------------
# SERVER telemetry UPDATE SIMULATOR
# -----------------
async def telemetry_updater():
    """Server-side background routine updating metrics, log queues, and asset prices."""
    while True:
        await asyncio.sleep(4)
        
        # 1. Update stats ticks
        db["metrics"]["total_users"] += random.randint(1, 3)
        db["metrics"]["active_wallets"] += random.randint(-2, 3)
        db["metrics"]["sponsored_gas"] = round(db["metrics"]["sponsored_gas"] + random.uniform(0.01, 0.08), 2)
        
        # 2. Update latencies
        db["health"]["latency"] = max(15, min(45, db["health"]["latency"] + random.randint(-3, 3)))
        db["health"]["load"] = max(60, min(98, db["health"]["load"] + random.randint(-4, 4)))
        
        # 3. Fetch live asset values from freecryptoapi (with random fallback)
        external_symbols = None
        try:
            api_key = FREE_CRYPTO_API_KEY
            symbols = ["ETH", "SOL", "MATIC", "BTC", "AVAX"]
            url = f"https://api.freecryptoapi.com/v1/getData?symbol={'+'.join(symbols)}"
            req = urllib.request.Request(url)
            req.add_header("Authorization", f"Bearer {api_key}")
            req.add_header("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36")
            req.add_header("Accept", "application/json")
            
            loop = asyncio.get_event_loop()
            def sync_fetch():
                with urllib.request.urlopen(req, timeout=2) as response:
                    return json.loads(response.read().decode())
                    
            res_data = await loop.run_in_executor(None, sync_fetch)
            if res_data.get("status") == "success":
                external_symbols = res_data.get("symbols", [])
        except Exception as e:
            pass

        if external_symbols:
            ext_map = {item["symbol"]: item for item in external_symbols}
            for asset in db["assets"]:
                sym = asset["symbol"]
                if sym in ext_map:
                    item = ext_map[sym]
                    price = float(item["last"])
                    change = round(float(item["daily_change_percentage"]), 2)
                    asset["price"] = price
                    asset["change24h"] = change
                    asset["recommendation"] = (
                        "Strong Buy" if change > 5 else
                        "Buy" if change > 1 else
                        "Hold" if change > -2 else
                        "Underperform"
                    )
                else:
                    multiplier = 1 if random.random() > 0.45 else -1
                    change = asset["price"] * (random.uniform(0.01, 0.09) / 100) * multiplier
                    asset["price"] = round(asset["price"] + change, 4 if asset["price"] < 5 else 2)
        else:
            for asset in db["assets"]:
                multiplier = 1 if random.random() > 0.45 else -1
                change = asset["price"] * (random.uniform(0.01, 0.09) / 100) * multiplier
                asset["price"] = round(asset["price"] + change, 4 if asset["price"] < 5 else 2)
            
        # 4. Resolve pending logs
        for log in db["logs"]:
            if log["status"] == "Pending" and random.random() > 0.65:
                success = random.random() > 0.12
                log["status"] = "Completed" if success else "Failed"
                log["payload"] = f"{round(random.uniform(0.01, 0.04), 3)} ETH Gas" if success else "Reverted: Out of Gas limit"
                
                # Resolve in ledger too
                for tx in db["ledger"]:
                    if tx["from"] == log["application"] and tx["status"] == "Pending":
                        tx["status"] = "Completed" if success else "Failed"
                        if not success:
                            tx["error"] = "Reverted: Out of Gas limit"
                            
        # 5. Periodically ingest random new transactions to queue
        if random.random() > 0.85:
            methods = ["eth_sendUserOperation", "eth_estimateUserOperationGas"]
            apps = ["FintechX App", "Nexus Wallet SDK", "Yield Protocol Admin"]
            method = random.choice(methods)
            app = random.choice(apps)
            random_hex = "0x" + "".join(random.choices("0123456789abcdef", k=4)) + "..." + "".join(random.choices("0123456789abcdef", k=4))
            
            new_tx = {
                "id": str(random.random()),
                "method": method,
                "requestId": random_hex,
                "application": app,
                "status": "Pending",
                "payload": "Waiting for bundler processing",
                "time": "Just now"
            }
            db["logs"].insert(0, new_tx)
            
            # Ledger counterpart
            random_hash = "0x" + "".join(random.choices("0123456789abcdef", k=40))
            new_ledger = {
                "id": str(random.random()),
                "hash": random_hash,
                "type": "Gas Sponsor",
                "asset": "ETH",
                "amount": 0.05,
                "from": app,
                "to": "Bundler Network",
                "status": "Pending",
                "gas": 0.0022,
                "time": "Just now"
            }
            db["ledger"].insert(0, new_ledger)

# Spawn simulator task in startup event
@app.on_event("startup")
async def startup_event():
    asyncio.create_task(telemetry_updater())
