const Chat = require("../models/chat.model");
const Thread = require("../models/thread.model");
const asyncHandler = require("../utils/asyncHandler");
const { getIO, onlineUsers } = require("../socket/socket");

// SEND MESSAGE
exports.sendMessage = asyncHandler(async (req, res) => {
    const { sender, receiver, message } = req.body;
    if (!sender || !receiver || !message) {
        return res.status(400).json({ message: "All fields are required" });
    }

    // Find or create thread
    let thread = await Thread.findOne({
        participants: { $all: [sender, receiver] },
    });
    if (!thread) {
        thread = await Thread.create({
            participants: [sender, receiver],
        });
    }

    // Create chat message
    const chat = await Chat.create({
        sender,
        receiver,
        message,
        thread: thread._id,
    });

    // Update thread with last message
    thread.lastMessage = message;
    thread.lastMessageTime = new Date();
    await thread.save();

    // Emit to receiver if online
    const receiverSocketId = onlineUsers.get(receiver);
    if (receiverSocketId) {
        getIO().to(receiverSocketId).emit("message", {
            sender,
            receiver,
            message,
            threadId: thread._id,
            timestamp: chat.createdAt,
        });
    }

    res.status(201).json({
        success: true,
        message: message,
        data: chat,
    });
});

// GET MESSAGES
exports.getMessages = asyncHandler(async (req, res) => {
    const { threadId } = req.params;

    if (!threadId) {
        return res.status(400).json({ message: "Thread ID is required" });
    }

    const messages = await Chat.find({ thread: threadId })
        .populate("sender", "name email")
        .populate("receiver", "name email")
        .sort({ createdAt: 1 });

    res.status(200).json({
        success: true,
        count: messages.length,
        data: messages,
    });
});
