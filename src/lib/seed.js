import { read, write, KEYS } from './storage.js';

function daysAgo(n, hour = 10, minute = 30) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

export const UNITS = ['Piece', 'Kg', 'Gram', 'Litre', 'ml', 'Metre', 'Box', 'Pack', 'Dozen', 'Bag'];

const DEFAULT_CATEGORIES = [
  'Groceries', 'Beverages', 'Dairy', 'Snacks', 'Household',
  'Personal Care', 'Stationery', 'Bakery', 'Frozen Foods', 'Spices',
];

function product(id, name, category, unit, purchasePrice, sellingPrice, qty, lowLimit, supplier, barcode) {
  return {
    id,
    name,
    sku: barcode,
    category,
    unit,
    purchasePrice,
    sellingPrice,
    quantity: qty,
    lowStockLimit: lowLimit,
    supplier,
    notes: '',
    createdAt: daysAgo(60),
    updatedAt: daysAgo(7),
  };
}

export function buildSeedProducts() {
  return [
    product('p01', 'Basmati Rice 5kg', 'Groceries', 'Bag', 8.5, 12.99, 42, 10, 'Sharma Distributors', '8901234500011'),
    product('p02', 'Sunflower Oil 1L', 'Groceries', 'Piece', 2.4, 3.75, 88, 20, 'Sharma Distributors', '8901234500028'),
    product('p03', 'Whole Wheat Flour 10kg', 'Groceries', 'Bag', 7.2, 10.5, 6, 8, 'Sharma Distributors', '8901234500035'),
    product('p04', 'Red Lentils 1kg', 'Groceries', 'Kg', 1.8, 2.95, 54, 15, 'Sharma Distributors', '8901234500042'),
    product('p05', 'Sugar 1kg', 'Groceries', 'Kg', 0.85, 1.35, 120, 25, 'Sharma Distributors', '8901234500059'),
    product('p06', 'Iodised Salt 1kg', 'Groceries', 'Kg', 0.35, 0.65, 160, 30, 'Sharma Distributors', '8901234500066'),

    product('p07', 'Instant Coffee 200g', 'Beverages', 'Pack', 4.2, 6.9, 35, 12, 'Brew & Co Wholesale', '8901234500073'),
    product('p08', 'Assam Tea 500g', 'Beverages', 'Pack', 3.1, 5.25, 48, 12, 'Brew & Co Wholesale', '8901234500080'),
    product('p09', 'Cola 2L Bottle', 'Beverages', 'Piece', 1.1, 1.99, 96, 24, 'Fizz Beverages Ltd', '8901234500097'),
    product('p10', 'Orange Juice 1L', 'Beverages', 'Piece', 1.6, 2.85, 4, 10, 'Fizz Beverages Ltd', '8901234500103'),
    product('p11', 'Mineral Water 1L x12', 'Beverages', 'Box', 2.9, 4.5, 27, 8, 'Fizz Beverages Ltd', '8901234500110'),

    product('p12', 'Full Cream Milk 1L', 'Dairy', 'Piece', 1.05, 1.65, 72, 24, 'Green Valley Dairy', '8901234500127'),
    product('p13', 'Cheddar Cheese 400g', 'Dairy', 'Piece', 3.4, 5.5, 22, 8, 'Green Valley Dairy', '8901234500134'),
    product('p14', 'Greek Yoghurt 500g', 'Dairy', 'Piece', 1.4, 2.4, 0, 10, 'Green Valley Dairy', '8901234500141'),
    product('p15', 'Salted Butter 250g', 'Dairy', 'Piece', 2.1, 3.45, 38, 12, 'Green Valley Dairy', '8901234500158'),

    product('p16', 'Potato Chips 150g', 'Snacks', 'Pack', 0.9, 1.6, 140, 30, 'Crunchy Foods', '8901234500165'),
    product('p17', 'Salted Peanuts 200g', 'Snacks', 'Pack', 1.2, 2.1, 65, 20, 'Crunchy Foods', '8901234500172'),
    product('p18', 'Chocolate Biscuits Pack', 'Snacks', 'Pack', 0.75, 1.4, 210, 40, 'Crunchy Foods', '8901234500189'),
    product('p19', 'Instant Noodles 4-pack', 'Snacks', 'Pack', 1.5, 2.75, 95, 25, 'Crunchy Foods', '8901234500196'),

    product('p20', 'Dish Soap 750ml', 'Household', 'Piece', 1.15, 2.05, 58, 15, 'CleanPro Supplies', '8901234500202'),
    product('p21', 'Laundry Detergent 3kg', 'Household', 'Box', 5.6, 8.9, 31, 10, 'CleanPro Supplies', '8901234500219'),
    product('p22', 'Floor Cleaner 1L', 'Household', 'Piece', 1.85, 3.2, 9, 12, 'CleanPro Supplies', '8901234500226'),
    product('p23', 'Garbage Bags 30pcs', 'Household', 'Pack', 1.05, 1.95, 74, 20, 'CleanPro Supplies', '8901234500233'),

    product('p24', 'Toothpaste 150g', 'Personal Care', 'Piece', 0.95, 1.75, 82, 20, 'PureCare Trading', '8901234500240'),
    product('p25', 'Shampoo 400ml', 'Personal Care', 'Piece', 2.3, 4.1, 47, 15, 'PureCare Trading', '8901234500257'),
    product('p26', 'Bath Soap 3-pack', 'Personal Care', 'Pack', 1.55, 2.7, 3, 12, 'PureCare Trading', '8901234500264'),
    product('p27', 'Hand Sanitiser 250ml', 'Personal Care', 'Piece', 1.25, 2.35, 66, 15, 'PureCare Trading', '8901234500271'),

    product('p28', 'A4 Copy Paper 500s', 'Stationery', 'Pack', 3.8, 5.95, 26, 8, 'OfficeLine Ltd', '8901234500288'),
    product('p29', 'Ballpoint Pens 10pk', 'Stationery', 'Pack', 0.8, 1.5, 112, 25, 'OfficeLine Ltd', '8901234500295'),
    product('p30', 'Spiral Notebook A5', 'Stationery', 'Piece', 0.65, 1.25, 88, 20, 'OfficeLine Ltd', '8901234500301'),

    product('p31', 'White Bread Loaf', 'Bakery', 'Piece', 0.85, 1.5, 24, 15, 'Golden Crust Bakery', '8901234500318'),
    product('p32', 'Chocolate Muffins 6pk', 'Bakery', 'Pack', 1.95, 3.4, 18, 8, 'Golden Crust Bakery', '8901234500325'),
    product('p33', 'Croissant 4pk', 'Bakery', 'Pack', 1.75, 3.1, 2, 8, 'Golden Crust Bakery', '8901234500332'),

    product('p34', 'Frozen Peas 1kg', 'Frozen Foods', 'Bag', 1.9, 3.25, 44, 12, 'ChillChain Logistics', '8901234500349'),
    product('p35', 'Ice Cream Tub 1L', 'Frozen Foods', 'Piece', 2.8, 4.75, 29, 10, 'ChillChain Logistics', '8901234500356'),
    product('p36', 'Frozen Chicken Nuggets 500g', 'Frozen Foods', 'Pack', 3.2, 5.4, 7, 10, 'ChillChain Logistics', '8901234500363'),

    product('p37', 'Turmeric Powder 200g', 'Spices', 'Pack', 1.05, 1.95, 62, 18, 'Spice Route Co', '8901234500370'),
    product('p38', 'Chilli Powder 200g', 'Spices', 'Pack', 1.15, 2.1, 55, 18, 'Spice Route Co', '8901234500387'),
    product('p39', 'Garam Masala 100g', 'Spices', 'Pack', 1.45, 2.6, 40, 15, 'Spice Route Co', '8901234500394'),
    product('p40', 'Cumin Seeds 250g', 'Spices', 'Pack', 1.6, 2.9, 0, 12, 'Spice Route Co', '8901234500400'),
  ];
}

export function buildSeedTransactions(products) {
  const txns = [];
  const types = ['in', 'out'];
  let seedNum = 1;

  for (let day = 45; day >= 0; day -= 1) {
    const perDay = 1 + ((day * 7) % 4);
    for (let t = 0; t < perDay; t += 1) {
      const prod = products[(day * 11 + t * 5) % products.length];
      const isIn = (day + t) % 3 === 0;
      let qty;
      if (isIn) {
        qty = 10 + ((day * 13 + t) % 40);
      } else {
        qty = 1 + ((day * 3 + t * 2) % Math.max(1, Math.min(12, prod.quantity)));
      }
      const hour = 9 + ((t * 3 + day) % 8);
      txns.push({
        id: `t${String(seedNum).padStart(4, '0')}`,
        type: isIn ? types[0] : types[1],
        productId: prod.id,
        productName: prod.name,
        quantity: qty,
        unit: prod.unit,
        rate: isIn ? prod.purchasePrice : prod.sellingPrice,
        reference: isIn ? `PO-${2000 + seedNum}` : `INV-${6000 + seedNum}`,
        note: '',
        date: daysAgo(day, hour, 15),
      });
      seedNum += 1;
    }
  }
  return txns;
}

export function seedIfNeeded() {
  const already = read(KEYS.seeded, false);
  if (already) {
    const products = read(KEYS.products, []);
    return {
      products,
      categories: read(KEYS.categories, DEFAULT_CATEGORIES),
      transactions: read(KEYS.transactions, []),
    };
  }
  const products = buildSeedProducts();
  const transactions = buildSeedTransactions(products);
  write(KEYS.products, products);
  write(KEYS.categories, DEFAULT_CATEGORIES);
  write(KEYS.transactions, transactions);
  write(KEYS.settings, {
    businessName: 'Stock. Go',
    currency: '$',
    lowStockGlobal: 10,
    ownerName: 'Store Owner',
  });
  write(KEYS.seeded, true);
  return { products, categories: DEFAULT_CATEGORIES, transactions };
}

export { DEFAULT_CATEGORIES };
