import dbConnect from '../../../lib/dbConnect';
import { stripe } from '../../../lib/stripe';
import authMiddleware from '../../../middleware/authMiddleware';
export default async function handler(req, res) {
  await dbConnect();
  await authMiddleware(req, res, async () => {
    const { conversationId, amount, buyerEmail } = req.body;
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [{ price_data: { currency: 'usd', product_data: { name: 'Payment Request' }, unit_amount: amount * 100 }, quantity: 1 }],
      mode: 'payment',
      success_url: `${process.env.NEXT_PUBLIC_APP_URL}/chat?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.NEXT_PUBLIC_APP_URL}/chat`,
      metadata: { conversationId, amount, buyerEmail }
    });
    res.json({ sessionUrl: session.url, sessionId: session.id });
  });
}