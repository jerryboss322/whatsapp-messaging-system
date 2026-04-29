import mongoose from 'mongoose';
const MessageSchema = new mongoose.Schema({
  conversationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Conversation', required: true },
  senderId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  recipientId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  content: String,
  type: { type: String, enum: ['text', 'payment_request', 'payment_confirmation', 'system'], default: 'text' },
  metadata: {
    paymentAmount: Number,
    paymentCurrency: String,
    stripeSessionId: String,
    paymentStatus: String,
  },
  read: { type: Boolean, default: false },
}, { timestamps: true });
export default mongoose.models.Message || mongoose.model('Message', MessageSchema);