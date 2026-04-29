import mongoose from 'mongoose';
const ConversationSchema = new mongoose.Schema({
  participants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  buyerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  adminId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  lastMessage: String,
  lastMessageAt: Date,
}, { timestamps: true });
export default mongoose.models.Conversation || mongoose.model('Conversation', ConversationSchema);