# Socket.IO Chat Events Documentation

## ⚠️ Important: Regular Conversations Only

**Socket.IO is used EXCLUSIVELY for regular chat conversations.**

- ✅ **Use Socket.IO for**: Direct messages, regular group conversations, chat
- ❌ **Do NOT use Socket.IO for**: Live rooms (use LiveKit for chat in live rooms)
- 📝 **Note**: Rooms/conversations are created via REST API, not Socket.IO. Socket.IO is only for chat events in existing conversations.

---

## Connection

### Base URL
- **Default**: `http://localhost:9084` (or your server URL)
- **Socket Path**: `/socket.io` (configurable via `SOCKET_PATH` env variable)

### Client Connection
```javascript
import io from 'socket.io-client';

const socket = io('http://localhost:9084', {
  path: '/socket.io',
  auth: {
    token: 'YOUR_JWT_TOKEN'
  }
});
```

### Authentication
- **Method 1**: JWT in handshake `auth: { token: "<JWT>" }`
- **Method 2**: JWT in header `Authorization: Bearer <JWT>`
- Server validates token and session before allowing connection

---

## Connection Lifecycle Events

### `connect` - Socket Connected

Emitted when socket successfully connects to the server.

**Client Side:**
```javascript
socket.on('connect', () => {
  console.log('Connected to Socket.IO');
  // Join conversation rooms after connection
});
```

---

### `disconnect` - Socket Disconnected

Emitted when socket disconnects from the server.

**Payload:**
```javascript
reason: string  // Disconnection reason
```

**Client Side:**
```javascript
socket.on('disconnect', (reason) => {
  console.log('Disconnected:', reason);
  // Handle disconnection in UI
});
```

**Server Behavior:**
- Unregisters connection from broker
- If reason is `'io server disconnect'`, reconnection is not allowed
- Checks reconnection attempts via broker (prevents infinite reconnection loops)
- Updates online user count (supports multiple connections per user)
- Logs warning if max reconnection attempts reached

---

### `reconnect` - Socket Reconnected

Emitted when socket successfully reconnects to the server.

**Client Side:**
```javascript
socket.on('reconnect', () => {
  console.log('Reconnected');
  // Rejoin conversation rooms if needed
  // Queued messages are automatically delivered
});
```

**Server Behavior:**
- Resets reconnection attempts counter
- Re-registers connection with broker
- Delivers any queued messages from fallback queue

---

## Client → Server Events (Emit)

### 1. `join` - Join Conversation Room

Join a conversation room to receive real-time updates.

**Payload:**
```javascript
{
  conversationId: string  // Required: Conversation ID
}
```

**Example:**
```javascript
socket.emit('join', { conversationId: 'conv123' });
```

**Server Behavior:**
- Validates user is a participant in the conversation (checks database)
- Uses retry mechanism with exponential backoff for database queries (max 3 attempts)
- Adds socket to conversation room via Socket.IO and broker
- Silent operation (no callback)
- Ignores invalid join attempts silently

---

### 2. `leave` - Leave Conversation Room

Leave a conversation room to stop receiving updates.

**Payload:**
```javascript
{
  conversationId: string  // Required: Conversation ID
}
```

**Example:**
```javascript
socket.emit('leave', { conversationId: 'conv123' });
```

**Server Behavior:**
- Removes socket from conversation room
- Silent operation (no callback)

---

### 3. `message:send` - Send Message

Send a message in a regular conversation.

**Payload:**
```javascript
{
  conversationId: string,        // Required: Conversation ID
  text?: string,                 // Optional: Message text
  type?: 'text' | 'image' | 'video' | 'file' | 'media',  // Optional: Message type (default: 'text')
  attachmentIds?: string[]       // Optional: Array of attachment IDs
}
```

**Callback:**
```javascript
(response) => {
  ok: boolean,      // true if successful, false if error
  message?: object,  // Created message object (if ok: true)
  error?: string    // Error message (if ok: false)
}
```

**Example:**
```javascript
socket.emit('message:send', {
  conversationId: 'conv123',
  text: 'Hello, world!',
  type: 'text',
  attachmentIds: []
}, (response) => {
  if (response.ok) {
    console.log('Message sent:', response.message);
  } else {
    console.error('Failed to send message:', response.error);
  }
});
```

**Server Behavior:**
- Uses retry mechanism with exponential backoff for message sending (max 3 attempts)
- Stores message in database via `chatRepo.sendMessage()`
- Uses broker to emit with fallback queue for offline users
- Emits `message:new` to all participants in the conversation room

**Server Emits:** `message:new` to all participants in the conversation room

---

### 4. `message:list` - Get Message History

Get list of messages in a conversation (message history).

**Payload:**
```javascript
{
  conversationId: string,  // Required: Conversation ID
  page?: number,          // Optional: Page number (default: 1)
  limit?: number          // Optional: Items per page (default: 10)
}
```

**Callback:**
```javascript
(response) => {
  ok: boolean,     // true if successful, false if error
  result?: object, // Paginated result object (if ok: true)
  error?: string   // Error message (if ok: false)
}
```

**Example:**
```javascript
socket.emit('message:list', {
  conversationId: 'conv123',
  page: 1,
  limit: 50
}, (response) => {
  if (response.ok) {
    console.log('Message history:', response.result);
  } else {
    console.error('Failed to get message history:', response.error);
  }
});
```

**Server Behavior:**
- Validates user is a participant in the conversation
- Retrieves messages from database via `chatRepo.listMessages()`
- Returns paginated result

---

### 5. `typing` - Typing Indicator

Send typing indicator to other participants.

**Payload:**
```javascript
{
  conversationId: string,  // Required: Conversation ID
  isTyping: boolean        // Required: true when typing, false when stopped
}
```

**Example:**
```javascript
// User starts typing
socket.emit('typing', {
  conversationId: 'conv123',
  isTyping: true
});

// User stops typing
socket.emit('typing', {
  conversationId: 'conv123',
  isTyping: false
});
```

**Server Behavior:**
- Broadcasts typing indicator to all other participants in the conversation room (not to sender)
- `isTyping` is coerced to boolean

**Server Emits:** `typing` to all other participants in the conversation room

---

### 6. `message:reaction:add` - Add Reaction

Add a reaction to a message.

**Payload:**
```javascript
{
  conversationId: string,  // Required: Conversation ID
  messageId: string,       // Required: Message ID
  type: string             // Required: Reaction type ('like', 'love', 'laugh', 'wow', 'sad', 'angry', 'thumbs_up', 'thumbs_down')
}
```

**Callback:**
```javascript
(response) => {
  ok: boolean,      // true if successful, false if error
  message?: object, // Updated message object (if ok: true)
  error?: string    // Error message (if ok: false)
}
```

**Example:**
```javascript
socket.emit('message:reaction:add', {
  conversationId: 'conv123',
  messageId: 'msg456',
  type: 'like'
}, (response) => {
  if (response.ok) {
    console.log('Reaction added:', response.message);
  } else {
    console.error('Failed to add reaction:', response.error);
  }
});
```

**Server Behavior:**
- Validates user is a participant in the conversation
- Adds reaction to message in database via `chatRepo.addReaction()`
- Emits reaction event with `action: 'added'`

**Server Emits:** `message:reaction` to all participants in the conversation room

---

### 7. `message:reaction:remove` - Remove Reaction

Remove a reaction from a message.

**Payload:**
```javascript
{
  conversationId: string,  // Required: Conversation ID
  messageId: string,       // Required: Message ID
  type?: string             // Optional: Specific reaction type to remove (if not provided, removes all user's reactions)
}
```

**Callback:**
```javascript
(response) => {
  ok: boolean,      // true if successful, false if error
  message?: object, // Updated message object (if ok: true)
  error?: string    // Error message (if ok: false)
}
```

**Example:**
```javascript
socket.emit('message:reaction:remove', {
  conversationId: 'conv123',
  messageId: 'msg456',
  type: 'like'  // Optional: remove specific reaction type
}, (response) => {
  if (response.ok) {
    console.log('Reaction removed:', response.message);
  } else {
    console.error('Failed to remove reaction:', response.error);
  }
});
```

**Server Behavior:**
- Validates user is a participant in the conversation
- Removes reaction from message in database via `chatRepo.removeReaction()`
- Emits reaction event with `action: 'removed'`

**Server Emits:** `message:reaction` to all participants in the conversation room

---

## Server → Client Events (Listen)

### 1. `message:new` - New Message Received

Emitted when a new message is sent in a conversation.

**Payload:**
```javascript
{
  conversationId: string,  // Conversation ID
  message: object          // Complete message object
}
```

**Example:**
```javascript
socket.on('message:new', (data) => {
  console.log('New message in', data.conversationId, ':', data.message);
  // Display message in UI
});
```

---

### 2. `typing` - Typing Indicator

Emitted when a user is typing or stops typing.

**Payload:**
```javascript
{
  conversationId: string,  // Conversation ID
  userId: string,          // User ID who is typing
  isTyping: boolean        // true when typing, false when stopped
}
```

**Example:**
```javascript
socket.on('typing', (data) => {
  if (data.isTyping) {
    console.log('User', data.userId, 'is typing in', data.conversationId);
    // Show typing indicator in UI
  } else {
    console.log('User', data.userId, 'stopped typing');
    // Hide typing indicator in UI
  }
});
```

---

### 3. `message:reaction` - Reaction Added/Removed

Emitted when a reaction is added or removed from a message.

**Payload:**
```javascript
{
  conversationId: string,  // Conversation ID
  messageId: string,        // Message ID
  userId: string,          // User ID who added/removed reaction
  type: string,            // Reaction type
  action: 'added' | 'removed'  // Action type
}
```

**Example:**
```javascript
socket.on('message:reaction', (data) => {
  console.log('Reaction', data.action, 'by', data.userId, 'on message', data.messageId);
  // Update message reactions in UI
});
```

---

## Complete Example Usage

```javascript
import io from 'socket.io-client';

// 1. Connect
const socket = io('http://localhost:9084', {
  path: '/socket.io',
  auth: { token: 'YOUR_JWT_TOKEN' }
});

// 2. Connection events
socket.on('connect', () => {
  console.log('Connected');
  // Join conversation after connection
  socket.emit('join', { conversationId: 'conv123' });
});

socket.on('disconnect', (reason) => {
  console.log('Disconnected:', reason);
});

socket.on('reconnect', () => {
  console.log('Reconnected');
  // Rejoin conversation rooms
  socket.emit('join', { conversationId: 'conv123' });
});

// 3. Join conversation room
socket.emit('join', { conversationId: 'conv123' });

// 4. Listen for new messages
socket.on('message:new', (data) => {
  console.log('New message:', data.message);
  // Display message in UI
});

// 5. Send message
socket.emit('message:send', {
  conversationId: 'conv123',
  text: 'Hello!',
  type: 'text'
}, (response) => {
  if (response.ok) {
    console.log('Message sent');
  }
});

// 6. Get message history
socket.emit('message:list', {
  conversationId: 'conv123',
  page: 1,
  limit: 50
}, (response) => {
  if (response.ok) {
    console.log('Message history:', response.result);
  }
});

// 7. Typing indicator
let typingTimer;
socket.emit('typing', { conversationId: 'conv123', isTyping: true });
clearTimeout(typingTimer);
typingTimer = setTimeout(() => {
  socket.emit('typing', { conversationId: 'conv123', isTyping: false });
}, 3000);

// 8. Listen for typing
socket.on('typing', (data) => {
  if (data.isTyping) {
    console.log('User', data.userId, 'is typing');
  }
});

// 9. Add reaction
socket.emit('message:reaction:add', {
  conversationId: 'conv123',
  messageId: 'msg456',
  type: 'like'
}, (response) => {
  if (response.ok) {
    console.log('Reaction added');
  }
});

// 10. Listen for reactions
socket.on('message:reaction', (data) => {
  console.log('Reaction', data.action, ':', data.type);
});

// 11. Leave conversation
socket.emit('leave', { conversationId: 'conv123' });
```

---

## Event Summary Table

### Client → Server Events

| Event | Payload | Callback | Description |
|-------|---------|----------|-------------|
| `join` | `{ conversationId }` | No | Join conversation room |
| `leave` | `{ conversationId }` | No | Leave conversation room |
| `message:send` | `{ conversationId, text?, type?, attachmentIds? }` | Yes | Send message |
| `message:list` | `{ conversationId, page?, limit? }` | Yes | Get message history |
| `typing` | `{ conversationId, isTyping }` | No | Typing indicator |
| `message:reaction:add` | `{ conversationId, messageId, type }` | Yes | Add reaction |
| `message:reaction:remove` | `{ conversationId, messageId, type? }` | Yes | Remove reaction |

### Server → Client Events

| Event | Payload | Description |
|-------|---------|-------------|
| `message:new` | `{ conversationId, message }` | New message received |
| `typing` | `{ conversationId, userId, isTyping }` | Typing indicator |
| `message:reaction` | `{ conversationId, messageId, userId, type, action }` | Reaction added/removed |

### Connection Lifecycle Events

| Event | Payload | Description |
|-------|---------|-------------|
| `connect` | None | Socket connected |
| `disconnect` | `reason: string` | Socket disconnected |
| `reconnect` | None | Socket reconnected |

---

## Notes

1. **Regular Conversations Only**: All these events are for regular chat conversations only.

2. **Room Joining**: Most events require joining the conversation room first via `join` event.

3. **Callbacks**: Events with callbacks return `{ ok: boolean, data?: object, error?: string }` format.

4. **Error Handling**: Always check `ok` field in callbacks and handle errors appropriately.

5. **Room Management**: Rooms/conversations are created and managed via REST API, not Socket.IO. Socket.IO is only for chat events.

6. **Reconnection**: Socket.IO automatically handles reconnection. Queued messages are delivered on reconnect via broker fallback queue.

7. **Live Rooms**: Live rooms use LiveKit for chat (via data channels), not Socket.IO. Socket.IO is only for regular conversations.

8. **Retry Mechanism**: The `join` and `message:send` events use exponential backoff retry (max 3 attempts) for database operations to handle transient network errors.

9. **Broker Service**: Messages are delivered via Socket.IO broker service which provides:
    - Fallback queue for offline users
    - Room management across multiple server instances
    - Connection tracking and reconnection handling

10. **Error Handling**: Most events silently ignore errors to prevent connection disruption. Always check callback `ok` field for operation success.
