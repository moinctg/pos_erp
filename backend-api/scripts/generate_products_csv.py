import csv
import random
from bd_products_data import CATEGORIES

price_ranges = {
    "rice-flour": (55, 180),
    "pulses": (110, 200),
    "spices": (80, 130),
    "edible-oil": (130, 350),
    "salt-sugar": (45, 150),
    "snacks-biscuits": (45, 180),
    "tea-coffee": (45, 250),
    "vegetables": (25, 60),
    "fruits": (60, 110),
    "fish": (450, 800),
    "meat-poultry": (500, 700),
    "dairy-eggs": (45, 200),
    "beverages": (45, 250),
    "soap-detergent": (40, 120),
    "personal-care": (45, 150),
    "household": (40, 200),
    "baby-care": (45, 500),
    "stationery": (40, 200),
    "bakery-bread": (40, 200),
    "frozen-food": (350, 600),
    "confectionery-sweets": (80, 140),
    "packaged-food": (70, 120),
}

expiring_categories = {"vegetables", "fruits", "fish", "meat-poultry", "bakery-bread", "frozen-food", "dairy-eggs"}

def extract_unit(name):
    if "1kg" in name or "5kg" in name or "25kg" in name:
        return "Kg"
    elif "500g" in name or "200g" in name or "250g" in name or "100g" in name:
        return "g"
    elif "1L" in name or "2L" in name or "5L" in name:
        return "L"
    elif "250ml" in name or "500ml" in name or "100ml" in name:
        return "ml"
    elif "pcs" in name or "pc" in name:
        return "Pc"
    return "Kg"

def extract_weight(name):
    if "25kg" in name:
        return "25"
    if "5kg" in name:
        return "5"
    if "1kg" in name:
        return "1"
    if "500g" in name:
        return "500"
    if "200g" in name:
        return "200"
    if "250g" in name:
        return "250"
    if "100g" in name:
        return "100"
    if "75g" in name:
        return "75"
    if "50g" in name:
        return "50"
    if "2L" in name:
        return "2"
    if "5L" in name:
        return "5"
    if "1L" in name:
        return "1"
    if "250ml" in name:
        return "250"
    if "500ml" in name:
        return "500"
    if "100ml" in name:
        return "100"
    return "1"

def generate_price(name, slug, purchase_min, purchase_max):
    multiplier = 1.0
    if "25kg" in name:
        multiplier = 20
    elif "5kg" in name:
        multiplier = 4.5
    elif "500g" in name:
        multiplier = 0.45
    elif "200g" in name or "250g" in name:
        multiplier = 0.22
    elif "100g" in name or "50g" in name:
        multiplier = 0.18
    
    purchase = round(purchase_min * multiplier, 2)
    selling = round(purchase * random.uniform(1.35, 1.5), 2)
    member_price = round(selling * 0.95, 2)
    wholesale_price = round(selling * 0.98, 2)
    return purchase, selling, member_price, wholesale_price

with open('products_upload.csv', 'w', newline='', encoding='utf-8') as f:
    writer = csv.writer(f)
    writer.writerow(['sku', 'name', 'barcode', 'category_name', 'brand_name', 'unit_name', 'purchase_price', 'selling_price', 'member_price', 'wholesale_price', 'discount_percent', 'tax_percent', 'product_type', 'min_stock_level', 'max_stock_level', 'description', 'has_expiry', 'weight', 'weight_unit'])
    
    counter = 1
    for cat in CATEGORIES:
        cat_name = cat["name"]
        slug = cat["slug"]
        has_expiry = slug in expiring_categories
        
        for sub in cat["subcategories"]:
            for english, bangla in sub["products"]:
                purchase_min, purchase_max = price_ranges.get(slug, (50, 100))
                purchase_price, selling_price, member_price, wholesale_price = generate_price(english, slug, purchase_min, purchase_max)
                
                unit = extract_unit(english)
                weight = extract_weight(english)
                weight_unit = "kg" if unit == "Kg" else ("L" if unit == "L" else ("g" if unit == "g" else "pc"))
                
                writer.writerow([
                    f'BD{counter:06d}',
                    english,
                    '',
                    cat_name,
                    '',
                    unit,
                    purchase_price,
                    selling_price,
                    member_price,
                    wholesale_price,
                    0,
                    5,
                    'grocery',
                    10,
                    100,
                    '',
                    str(has_expiry).lower(),
                    weight,
                    weight_unit
                ])
                counter += 1

print(f"Generated {counter-1} products to products_upload.csv")