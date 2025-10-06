# Manual API Testing Guide for Polling Vote Endpoints

This guide provides step-by-step instructions to manually test the polling vote API endpoints.

## Prerequisites

1. Backend server should be running on `http://localhost:3000`
2. Database should be set up and running
3. Use a tool like Postman, Insomnia, or curl

## Test Scenarios

### 1. Setup - Register Users and Create Poll

#### Register Admin User
```bash
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Admin User",
    "email": "admin@test.com",
    "password": "Admin123!",
    "role": "admin"
  }'
```

**Expected Response:**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "uuid",
    "name": "Admin User",
    "email": "admin@test.com",
    "role": "admin"
  }
}
```

**Save the `access_token` as `ADMIN_TOKEN`**

---

#### Register Regular User
```bash
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Regular User",
    "email": "user@test.com",
    "password": "User123!",
    "role": "user"
  }'
```

**Save the `access_token` as `USER_TOKEN`**

---

#### Create a Poll (Admin Only)
```bash
curl -X POST http://localhost:3000/polls \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ADMIN_TOKEN" \
  -d '{
    "title": "What is your favorite programming language?",
    "description": "Vote for your favorite language",
    "isPublic": true,
    "expiresInMinutes": 60,
    "options": [
      { "text": "JavaScript" },
      { "text": "Python" },
      { "text": "Java" },
      { "text": "Go" }
    ]
  }'
```

**Expected Response:**
```json
{
  "id": "poll-uuid",
  "title": "What is your favorite programming language?",
  "description": "Vote for your favorite language",
  "isPublic": true,
  "expiresAt": "2025-10-05T20:14:26.000Z",
  "options": [
    {
      "id": "option-uuid-1",
      "text": "JavaScript"
    },
    {
      "id": "option-uuid-2",
      "text": "Python"
    },
    ...
  ]
}
```

**Save the `poll.id` as `POLL_ID` and one of the `options[0].id` as `OPTION_ID`**

---

### 2. Vote API Tests

#### Test 1: Successfully Cast a Vote
```bash
curl -X POST http://localhost:3000/polls/POLL_ID/vote \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer USER_TOKEN" \
  -d '{
    "optionId": "OPTION_ID"
  }'
```

**Expected Response (201 Created):**
```json
{
  "id": "vote-uuid",
  "userId": "user-uuid",
  "pollOptionId": "option-uuid",
  "createdAt": "2025-10-05T19:14:26.000Z",
  "updatedAt": "2025-10-05T19:14:26.000Z"
}
```

---

#### Test 2: Vote Without Authentication
```bash
curl -X POST http://localhost:3000/polls/POLL_ID/vote \
  -H "Content-Type: application/json" \
  -d '{
    "optionId": "OPTION_ID"
  }'
```

**Expected Response (401 Unauthorized):**
```json
{
  "statusCode": 401,
  "message": "Unauthorized"
}
```

---

#### Test 3: Vote with Invalid Option ID
```bash
curl -X POST http://localhost:3000/polls/POLL_ID/vote \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer USER_TOKEN" \
  -d '{
    "optionId": "invalid-uuid"
  }'
```

**Expected Response (400 Bad Request):**
```json
{
  "statusCode": 400,
  "message": ["optionId must be a UUID"],
  "error": "Bad Request"
}
```

---

#### Test 4: Vote with Missing Option ID
```bash
curl -X POST http://localhost:3000/polls/POLL_ID/vote \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer USER_TOKEN" \
  -d '{}'
```

**Expected Response (400 Bad Request):**
```json
{
  "statusCode": 400,
  "message": ["optionId should not be empty", "optionId must be a UUID"],
  "error": "Bad Request"
}
```

---

#### Test 5: Vote on Non-Existent Poll
```bash
curl -X POST http://localhost:3000/polls/00000000-0000-0000-0000-000000000000/vote \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer USER_TOKEN" \
  -d '{
    "optionId": "OPTION_ID"
  }'
```

**Expected Response (404 Not Found):**
```json
{
  "statusCode": 404,
  "message": "Poll not found",
  "error": "Not Found"
}
```

---

#### Test 6: Vote with Option from Different Poll
First, create another poll and get its option ID, then try to vote on the first poll with the second poll's option.

```bash
curl -X POST http://localhost:3000/polls/POLL_ID/vote \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer USER_TOKEN" \
  -d '{
    "optionId": "DIFFERENT_POLL_OPTION_ID"
  }'
```

**Expected Response (400 Bad Request):**
```json
{
  "statusCode": 400,
  "message": "Invalid poll option",
  "error": "Bad Request"
}
```

---

### 3. Poll Results API Tests

#### Test 7: Get Results After Voting
```bash
curl -X GET http://localhost:3000/polls/POLL_ID/results \
  -H "Authorization: Bearer USER_TOKEN"
```

**Expected Response (200 OK):**
```json
{
  "id": "poll-uuid",
  "title": "What is your favorite programming language?",
  "description": "Vote for your favorite language",
  "expiresAt": "2025-10-05T20:14:26.000Z",
  "isExpired": false,
  "totalVotes": 1,
  "options": [
    {
      "id": "option-uuid-1",
      "text": "JavaScript",
      "voteCount": 1,
      "percentage": 100
    },
    {
      "id": "option-uuid-2",
      "text": "Python",
      "voteCount": 0,
      "percentage": 0
    },
    ...
  ],
  "createdBy": {
    "id": "admin-uuid",
    "name": "Admin User"
  }
}
```

---

#### Test 8: Get Results Without Voting (Should Fail)
Register a new user who hasn't voted:

```bash
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "New User",
    "email": "newuser@test.com",
    "password": "NewUser123!",
    "role": "user"
  }'
```

**Save the new `access_token` as `NEW_USER_TOKEN`**

Then try to get results:

```bash
curl -X GET http://localhost:3000/polls/POLL_ID/results \
  -H "Authorization: Bearer NEW_USER_TOKEN"
```

**Expected Response (403 Forbidden):**
```json
{
  "statusCode": 403,
  "message": "You can only view results after the poll expires or if you have voted",
  "error": "Forbidden"
}
```

---

#### Test 9: Get Poll Details with Vote Counts
```bash
curl -X GET http://localhost:3000/polls/POLL_ID \
  -H "Authorization: Bearer USER_TOKEN"
```

**Expected Response (200 OK):**
```json
{
  "id": "poll-uuid",
  "title": "What is your favorite programming language?",
  "description": "Vote for your favorite language",
  "isPublic": true,
  "expiresAt": "2025-10-05T20:14:26.000Z",
  "createdAt": "2025-10-05T19:14:26.000Z",
  "createdBy": {
    "id": "admin-uuid",
    "name": "Admin User",
    "email": "admin@test.com"
  },
  "options": [
    {
      "id": "option-uuid-1",
      "text": "JavaScript",
      "voteCount": 1
    },
    {
      "id": "option-uuid-2",
      "text": "Python",
      "voteCount": 0
    },
    ...
  ],
  "isExpired": false
}
```

---

### 4. Edge Cases

#### Test 10: Vote on Expired Poll
Create a poll that expires immediately:

```bash
curl -X POST http://localhost:3000/polls \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ADMIN_TOKEN" \
  -d '{
    "title": "Expired Poll",
    "description": "This poll expires immediately",
    "isPublic": true,
    "expiresInMinutes": 0,
    "options": [
      { "text": "Option 1" },
      { "text": "Option 2" }
    ]
  }'
```

Wait a moment, then try to vote:

```bash
curl -X POST http://localhost:3000/polls/EXPIRED_POLL_ID/vote \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer USER_TOKEN" \
  -d '{
    "optionId": "EXPIRED_OPTION_ID"
  }'
```

**Expected Response (400 Bad Request):**
```json
{
  "statusCode": 400,
  "message": "Poll has expired",
  "error": "Bad Request"
}
```

---

#### Test 11: Try to Vote Twice (If Guard Prevents)
Try to vote again on the same poll:

```bash
curl -X POST http://localhost:3000/polls/POLL_ID/vote \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer USER_TOKEN" \
  -d '{
    "optionId": "OPTION_ID"
  }'
```

**Expected Response (depends on VoteGuard implementation):**
If the guard prevents duplicate votes:
```json
{
  "statusCode": 400,
  "message": "You have already voted on this poll",
  "error": "Bad Request"
}
```

---

## Testing Checklist

- [ ] User can successfully cast a vote with valid credentials
- [ ] Voting requires authentication (401 without token)
- [ ] Invalid option ID returns 400 error
- [ ] Missing option ID returns 400 error
- [ ] Non-existent poll returns 404 error
- [ ] Option from different poll returns 400 error
- [ ] Users who voted can see results
- [ ] Users who haven't voted cannot see results (unless expired)
- [ ] Poll details show vote counts
- [ ] Cannot vote on expired polls
- [ ] Vote guard prevents duplicate voting (if implemented)
- [ ] Percentage calculations are correct

---

## Notes

- Replace `ADMIN_TOKEN`, `USER_TOKEN`, `POLL_ID`, `OPTION_ID` with actual values from responses
- All timestamps are in ISO 8601 format
- UUIDs are version 4 format
- The backend should be running on port 3000 (default)
