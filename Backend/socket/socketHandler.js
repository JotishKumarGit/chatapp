import User from '../models/User.js';

const userSocketMap = new Map(); // userId -> socketId

export const setupSocket = (io) => {
    io.on('connection', (socket) => {
        console.log('✅ User connected:', socket.id);

        // User setup with authentication
        socket.on('setup', async (userId) => {
            if (userId) {
                socket.join(userId);
                userSocketMap.set(userId, socket.id);

                // Update user online status
                await User.findByIdAndUpdate(userId, {
                    isOnline: true,
                    lastSeen: new Date(),
                });

                // Emit to all users that this user is online
                socket.broadcast.emit('user-online', userId);

                console.log(`User ${userId} joined room`);
            }
        });

        // Join conversation room
        socket.on('join-conversation', (conversationId) => {
            socket.join(conversationId);
            console.log(`User joined conversation: ${conversationId}`);
        });

        // Send message event
        socket.on('send-message', (message) => {
            const { conversation } = message;

            if (conversation?.participants) {
                conversation.participants.forEach((participant) => {
                    if (participant._id !== message.sender._id) {
                        io.to(participant._id).emit('receive-message', message);
                    }
                });
            }
        });

        // Typing indicator
        socket.on('typing', ({ conversationId, userId }) => {
            socket.to(conversationId).emit('user-typing', { conversationId, userId });
        });

        socket.on('stop-typing', ({ conversationId, userId }) => {
            socket.to(conversationId).emit('user-stop-typing', { conversationId, userId });
        });

        // Message delivered
        socket.on('message-delivered', ({ messageId, userId }) => {
            socket.broadcast.emit('message-status-update', {
                messageId,
                userId,
                status: 'delivered',
            });
        });

        // Message read
        socket.on('message-read', ({ messageId, userId }) => {
            socket.broadcast.emit('message-status-update', {
                messageId,
                userId,
                status: 'read',
            });
        });

        // Disconnect
        socket.on('disconnect', async () => {
            console.log('❌ User disconnected:', socket.id);

            // Find userId from socket
            let disconnectedUserId = null;
            for (let [userId, sockId] of userSocketMap.entries()) {
                if (sockId === socket.id) {
                    disconnectedUserId = userId;
                    userSocketMap.delete(userId);
                    break;
                }
            }

            if (disconnectedUserId) {
                // Update user offline status
                await User.findByIdAndUpdate(disconnectedUserId, {
                    isOnline: false,
                    lastSeen: new Date(),
                });

                // Emit to all users that this user is offline
                socket.broadcast.emit('user-offline', disconnectedUserId);
            }
        });
    });
};

export const getReceiverSocketId = (userId) => {
    return userSocketMap.get(userId);
};