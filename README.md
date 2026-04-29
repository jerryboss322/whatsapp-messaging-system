# WhatsApp-Style Messaging System

## Setup
1. Run `npm install`
2. Set up MongoDB (local or Atlas) and update `.env.local`
3. Set up Stripe (test keys) and update `.env.local`
4. Run `npm run dev` to start development server

## Default admin (create manually or via script)
Use MongoDB Compass or CLI to insert:
```js
db.users.insertOne({
  name: "Admin",
  email: "admin@example.com",
  password: "$2a$10$...", // bcrypt hash of "admin123"
  role: "admin"
})
```

## Features
- Real-time chat (Socket.io)
- Typing indicators
- Online status
- Payment requests (Stripe)
- Buyer & admin interfaces

## Scaling
See architecture notes in original design.