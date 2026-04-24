# Network Setup Guide - Local Development Access

This guide helps you access the frontend applications from other laptops on your network.

## How It Works

The frontend applications now **automatically detect** the backend URL based on where they're accessed from:

- **Local access** (localhost): Connects to `http://localhost:8080`
- **Network access** (IP address): Connects to `http://YOUR_IP:8080`

## Starting All Services

### 1. Admin Frontend (Port 5173/5174)
```bash
cd admin-frontend
npm install
npm run dev
```

### 2. Store Frontend (Port 3000/3001/3002)
```bash
cd store-frontend
npm install
npm run dev
```

### 3. Backend (Port 8080)
```bash
cd backend/ecommerce
./mvnw spring-boot:run
```

## Accessing from Another Laptop

### Find Your Machine's IP
On Windows (PowerShell):
```powershell
ipconfig
```
Look for "IPv4 Address" (typically starts with 192.168.x.x or 10.x.x.x)

### Access the Applications

Replace `YOUR_IP` with your actual IP address:

| App | Local URL | Network URL |
|-----|-----------|-------------|
| Admin Frontend | http://localhost:5174/ | http://YOUR_IP:5174/ |
| Store Frontend | http://localhost:3002/ | http://YOUR_IP:3002/ |
| Backend API | http://localhost:8080/ | http://YOUR_IP:8080/ |

### Example
If your IP is `192.168.1.106`:
- Admin: http://192.168.1.106:5174/
- Store: http://192.168.1.106:3002/
- API: http://192.168.1.106:8080/

## Custom Backend URL (Optional)

If auto-detection doesn't work, set the backend URL manually:

### Admin Frontend
Edit `admin-frontend/.env`:
```
VITE_API_BASE_URL=http://192.168.1.106:8080
```

### Store Frontend
Edit `store-frontend/.env`:
```
VITE_API_BASE_URL=http://192.168.1.106:8080
```

Then restart the dev servers.

## Troubleshooting

### Frontend loads but shows "Connection Error"
1. Check if the backend server is running: `http://YOUR_IP:8080/`
2. Verify you're using the correct IP address
3. Check firewall settings - port 8080 should be accessible
4. Manually set `VITE_API_BASE_URL` in `.env` file

### Can't access from other laptop
1. Ensure both machines are on the same network
2. Verify the machine running the servers is accessible: `ping YOUR_IP`
3. Check Windows Firewall - allow Node.js and Java through the firewall
4. Try using a different IP (e.g., 10.5.0.2 instead of 192.168.x.x)

### Port Already in Use
The Vite servers will automatically try the next port (e.g., 5174→5175, 3002→3003)
Check the terminal output for the actual port being used.
