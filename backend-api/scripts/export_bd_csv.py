import random

# Minimal seed data export
CATEGORIES = [
    ("Rice & Flour", "rice-flour"),
    ("Pulses", "pulses"),
    ("Spices", "spices"),
    ("Edible Oil", "edible-oil"),
    ("Salt & Sugar", "salt-sugar"),
    ("Snacks & Biscuits", "snacks-biscuits"),
    ("Tea/Coffee", "tea-coffee"),
    ("Vegetables", "vegetables"),
    ("Fruits", "fruits"),
    ("Fish", "fish"),
    ("Meat & Poultry", "meat-poultry"),
    ("Dairy & Eggs", "dairy-eggs"),
    ("Beverages", "beverages"),
    ("Soap & Detergent", "soap-detergent"),
    ("Personal Care", "personal-care"),
    ("Household", "household"),
    ("Baby Care", "baby-care"),
    ("Stationery", "stationery"),
    ("Bakery & Bread", "bakery-bread"),
    ("Frozen Food", "frozen-food"),
    ("Confectionery & Sweets", "confectionery-sweets"),
    ("Packaged Food", "packaged-food"),
]

# All products from bd_products_data.py
from bd_products_data import CATEGORIES as FULL_CATEGORIES

print("sku,name,barcode,category_name,brand_name,unit_name,purchase_price,selling_price,member_price,wholesale_price,discount_percent,tax_percent,product_type,min_stock_level,max_stock_level,description,has_expiry,weight,weight_unit")

counter = 1
for cat in FULL_CATEGORIES:
    cat_name = cat["name"]
    cat_slug = cat["slug"]
    for sub in cat["subcategories"]:
        for english, bangla in sub["products"]:
            price_map = {
                "fish": (450, 600),
                "meat-poultry": (500, 680),
                "vegetables": (25, 45),
                "fruits": (60, 110),
                "rice-flour": (55, 75),
                "pulses": (110, 150),
                "spices": (80, 130),
                "edible-oil": (130, 175),
                "beverages": (45, 75),
                "bakery-bread": (40, 70),
                "frozen-food": (350, 500),
                "confectionery-sweets": (80, 140),
                "packaged-food": (70, 120),
            }
            purchase, selling = price_map.get(cat_slug, (50, 90))
            purchase = round(purchase, 2)
            selling = round(selling, 2)
            member_price = round(selling * 0.95, 2)
            wholesale_price = round(selling * 0.98, 2)
            
            # Guess unit from name
            unit = "kg" if "kg" in english.lower() else ("L" if "L" in english else ("ml" if "ml" in english.lower() else "pc"))
            
            has_expiry = "true" if cat_slug in ["vegetables", "fruits", "fish", "meat-poultry", "dairy-eggs", "bakery-bread", "frozen-food"] else "false"
            
            print(f"BD{counter:06d},{english},,{cat_name},,kg,{purchase},{selling},{member_price},{wholesale_price},0,0,grocery,5,200,,{has_expiry},,")
            counter += 1
            if counter > 500:
                break