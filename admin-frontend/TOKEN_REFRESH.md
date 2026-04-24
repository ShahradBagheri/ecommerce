# Token Refresh Documentation

## Overview

The app now automatically refreshes expired access tokens using the refresh token stored in HTTP-only cookies.

## How it works

### 1. **Login Flow**
- Backend sends `refreshToken` in HTTP-only cookie after login
- Frontend stores `accessToken` in localStorage
- Frontend stores `deviceId` in localStorage for logout

### 2. **Token Expiration Handling**
When a request returns 401 (Unauthorized):
- `apiService` automatically calls `POST /auth/refresh`
- Backend returns new `accessToken` using refresh token from cookies
- Frontend updates `accessToken` in localStorage
- Original request is **automatically retried** with new token
- User doesn't see any interruption

### 3. **Refresh Token Failure**
If token refresh fails (refresh token expired):
- User is redirected to `/signin`
- `authToken` and `deviceId` are cleared
- User must login again

## Using the API Service

### Basic Usage

```typescript
import { apiService } from "../../services/apiService";

// Make a GET request
const data = await apiService.request<UserData>("/api/users/profile");

// Make a POST request
const result = await apiService.request("/api/data", {
  method: "POST",
  body: JSON.stringify({ key: "value" }),
});

// Make a request with custom headers
const custom = await apiService.request("/api/endpoint", {
  method: "PUT",
  headers: {
    "X-Custom-Header": "value",
  },
  body: JSON.stringify(payload),
});
```

### Features

✅ Automatic JWT refresh on 401
✅ Credentials included (cookies sent automatically)
✅ Type-safe with TypeScript generics
✅ Automatic retry after token refresh
✅ Auto-redirect to login if refresh fails
✅ Clean error handling

## Backend Requirements

### Login Endpoint
```java
@PostMapping("/login")
public ResponseEntity<AuthResponse> login(@RequestBody LoginRequest request,
                                          HttpServletResponse response) {
    AuthResponse auth = authenticationService.login(request);
    
    Cookie cookie = new Cookie("refreshToken", auth.refreshToken());
    cookie.setHttpOnly(true);
    cookie.setSecure(true);
    cookie.setPath("/auth/refresh");
    cookie.setMaxAge((int) (refreshExpiration / 1000));
    response.addCookie(cookie);
    
    return ResponseEntity.ok(new AuthResponse(auth.accessToken(), null));
}
```

### Refresh Endpoint
```java
@PostMapping("/auth/refresh")
public ResponseEntity<RefreshResponse> refresh(HttpServletRequest request) {
    // Extract refresh token from cookies
    Cookie refreshTokenCookie = Arrays.stream(request.getCookies())
        .filter(c -> "refreshToken".equals(c.getName()))
        .findFirst()
        .orElse(null);
    
    String newAccessToken = authenticationService.refreshToken(
        refreshTokenCookie.getValue()
    );
    
    return ResponseEntity.ok(new RefreshResponse(newAccessToken));
}
```

## Example Flow

### Success Case
```
User's API Request (with expired token)
    ↓
apiService.request() detects 401
    ↓
Calls POST /auth/refresh (with refresh token in cookie)
    ↓
Backend returns new accessToken
    ↓
Frontend updates localStorage
    ↓
Original request RETRIED with new token
    ↓
Request succeeds, user continues
```

### Failure Case
```
User's API Request (token expired)
    ↓
Token refresh fails (401 on /auth/refresh)
    ↓
localStorage cleared
    ↓
window.location.href = "/signin"
    ↓
User redirected to login page
```

## Current Implementation

All API calls should now use `apiService.request()` instead of raw `fetch()`:

### ❌ Before (manual refresh)
```typescript
const response = await fetch(`/api/endpoint`, {
  headers: { Authorization: `Bearer ${token}` },
});
```

### ✅ After (automatic refresh)
```typescript
import { apiService } from "../../services/apiService";

const data = await apiService.request("/api/endpoint");
// Token refresh handled automatically
```

## Future Enhancements

- Add retry count limit to prevent infinite loops
- Add exponential backoff for failed refreshes
- Cache token expiration time to proactively refresh
- Add request queue during token refresh
- Store refresh token expiration time
