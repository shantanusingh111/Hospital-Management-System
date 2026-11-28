import mongoose from 'mongoose';
const InventorySchema = new mongoose.Schema({
  itemName: { type: String, required: true },
  category: { type: String, enum: ['Medicine', 'Equipment', 'Supply'], required: true },
  stockCount: { type: Number, required: true },
  lowStockAlertLimit: { type: Number, default: 10 }
}, { timestamps: true });
export default mongoose.model('Inventory', InventorySchema);