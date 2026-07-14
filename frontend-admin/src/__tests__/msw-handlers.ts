import { http, HttpResponse } from 'msw'

// Mock Bangladeshi product data (400+ products)
const mockProducts = [
  { id: '1', sku: 'BD000001', name: 'Miniket Rice 1kg', product_type: 'grocery', selling_price: 75.00, purchase_price: 55.00, member_price: 71.25, wholesale_price: 72.50, is_active: true, discount_percent: 0, min_stock_level: 10, max_stock_level: 200, has_expiry: true, category: { name: 'Rice & Flour' } },
  { id: '2', sku: 'BD000002', name: 'Miniket Rice 5kg', product_type: 'grocery', selling_price: 350.00, purchase_price: 250.00, member_price: 332.50, wholesale_price: 340.00, is_active: true, discount_percent: 5, min_stock_level: 10, max_stock_level: 200, has_expiry: true, category: { name: 'Rice & Flour' } },
  { id: '3', sku: 'BD000003', name: 'Wheat Flour 1kg', product_type: 'grocery', selling_price: 80.00, purchase_price: 60.00, member_price: 76.00, wholesale_price: 78.00, is_active: true, discount_percent: 0, min_stock_level: 10, max_stock_level: 200, has_expiry: true, category: { name: 'Rice & Flour' } },
  { id: '4', sku: 'BD000004', name: 'Red Lentil 1kg', product_type: 'grocery', selling_price: 150.00, purchase_price: 110.00, member_price: 142.50, wholesale_price: 147.50, is_active: true, discount_percent: 5, min_stock_level: 10, max_stock_level: 200, has_expiry: true, category: { name: 'Pulses' } },
  { id: '5', sku: 'BD000005', name: 'Turmeric Powder 200g', product_type: 'grocery', selling_price: 130.00, purchase_price: 80.00, member_price: 123.50, wholesale_price: 126.50, is_active: true, discount_percent: 5, min_stock_level: 10, max_stock_level: 200, has_expiry: true, category: { name: 'Spices' } },
  { id: '6', sku: 'BD000006', name: 'Soybean Oil 1L', product_type: 'grocery', selling_price: 175.00, purchase_price: 130.00, member_price: 166.25, wholesale_price: 171.25, is_active: true, discount_percent: 5, min_stock_level: 10, max_stock_level: 200, has_expiry: true, category: { name: 'Edible Oil' } },
  { id: '7', sku: 'BD000007', name: 'Iodized Salt 1kg', product_type: 'grocery', selling_price: 60.00, purchase_price: 40.00, member_price: 57.00, wholesale_price: 58.00, is_active: true, discount_percent: 0, min_stock_level: 10, max_stock_level: 200, has_expiry: false, category: { name: 'Salt & Sugar' } },
  { id: '8', sku: 'BD000008', name: 'Glucose Biscuit 250g', product_type: 'grocery', selling_price: 55.00, purchase_price: 30.00, member_price: 52.25, wholesale_price: 54.25, is_active: true, discount_percent: 5, min_stock_level: 10, max_stock_level: 200, has_expiry: true, category: { name: 'Snacks & Biscuits' } },
  { id: '9', sku: 'BD000009', name: 'Black Tea 250g', product_type: 'grocery', selling_price: 320.00, purchase_price: 200.00, member_price: 304.00, wholesale_price: 314.00, is_active: true, discount_percent: 5, min_stock_level: 10, max_stock_level: 200, has_expiry: true, category: { name: 'Tea, Coffee & Hot Drinks' } },
  { id: '10', sku: 'BD000010', name: 'Potato 1kg', product_type: 'vegetable', selling_price: 45.00, purchase_price: 25.00, member_price: 42.75, wholesale_price: 44.25, is_active: true, discount_percent: 5, min_stock_level: 10, max_stock_level: 200, has_expiry: true, category: { name: 'Vegetables' } },
  { id: '11', sku: 'BD000011', name: 'Banana 1kg', product_type: 'vegetable', selling_price: 110.00, purchase_price: 60.00, member_price: 104.50, wholesale_price: 107.50, is_active: true, discount_percent: 5, min_stock_level: 10, max_stock_level: 200, has_expiry: true, category: { name: 'Fruits' } },
  { id: '12', sku: 'BD000012', name: 'Rohu Fish 1kg', product_type: 'fish', selling_price: 600.00, purchase_price: 450.00, member_price: 570.00, wholesale_price: 588.00, is_active: true, discount_percent: 5, min_stock_level: 10, max_stock_level: 200, has_expiry: true, category: { name: 'Fish' } },
  { id: '13', sku: 'BD000013', name: 'Broiler Chicken 1kg', product_type: 'meat', selling_price: 680.00, purchase_price: 500.00, member_price: 646.00, wholesale_price: 666.40, is_active: true, discount_percent: 5, min_stock_level: 10, max_stock_level: 200, has_expiry: true, category: { name: 'Meat & Poultry' } },
  { id: '14', sku: 'BD000014', name: 'Fresh Milk 1L', product_type: 'grocery', selling_price: 90.00, purchase_price: 60.00, member_price: 85.50, wholesale_price: 88.20, is_active: true, discount_percent: 5, min_stock_level: 10, max_stock_level: 200, has_expiry: true, category: { name: 'Dairy & Eggs' } },
  { id: '15', sku: 'BD000015', name: 'Orange Juice 1L', product_type: 'grocery', selling_price: 45.00, purchase_price: 25.00, member_price: 42.75, wholesale_price: 44.25, is_active: true, discount_percent: 5, min_stock_level: 10, max_stock_level: 200, has_expiry: true, category: { name: 'Beverages' } },
]

// Generate more products to reach 400+
for (let i = 16; i <= 420; i++) {
  mockProducts.push({
    id: String(i),
    sku: `BD${String(i).padStart(6, '0')}`,
    name: `Product ${i}`,
    product_type: ['grocery', 'vegetable', 'fish', 'meat'][i % 4] as string,
    selling_price: +(Math.random() * 500 + 50).toFixed(2),
    purchase_price: +(Math.random() * 300 + 20).toFixed(2),
    member_price: +(Math.random() * 450 + 30).toFixed(2),
    wholesale_price: +(Math.random() * 480 + 40).toFixed(2),
    is_active: true,
    discount_percent: Math.floor(Math.random() * 10),
    min_stock_level: 10,
    max_stock_level: 200,
    has_expiry: true,
    category: { name: `Category ${Math.floor(i/50) + 1}` }
  })
}

export const handlers = [
  http.post('*/api/v1/auth/login', () => {
    return HttpResponse.json({
      access_token: 'mock-access-token',
      refresh_token: 'mock-refresh-token',
      mfa_required: false,
    })
  }),

  http.get('*/api/v1/dashboard/stats', () => {
    return HttpResponse.json({
      total_members: 500,
      total_orders: 1200,
      total_revenue: 2500000,
      active_loans: 150,
    })
  }),

  http.get('*/api/v1/members', () => {
    return HttpResponse.json({
      items: [
        { id: 1, name: 'John Doe', phone: '01712345678', membership_no: 'MEM001' },
        { id: 2, name: 'Jane Smith', phone: '01798765432', membership_no: 'MEM002' },
      ],
      total: 2,
    })
  }),

  http.get('*/api/v1/products/', () => {
    return HttpResponse.json({
      items: mockProducts,
      total: mockProducts.length,
      page: 1,
      size: 50,
    })
  }),

  http.get('*/api/v1/products/categories', () => {
    const categories = Array.from({ length: 24 }, (_, i) => ({
      id: String(i),
      name: `Category ${i + 1}`,
      slug: `category-${i + 1}`
    }))
    return HttpResponse.json({
      items: categories,
      total: categories.length,
    })
  }),

  http.get('*/api/v1/ecommerce/products', () => {
    return HttpResponse.json({
      items: mockProducts,
      total: mockProducts.length,
      page: 1,
      size: 50,
    })
  }),

  http.get('*/api/v1/ecommerce/categories', () => {
    const categories = Array.from({ length: 24 }, (_, i) => ({
      id: String(i),
      name: `Category ${i + 1}`,
      slug: `category-${i + 1}`
    }))
    return HttpResponse.json(categories)
  }),
]
