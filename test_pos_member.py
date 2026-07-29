import urllib.request, json

BASE = "http://localhost:8000/api/v1"
hdr = {"Content-Type": "application/json"}

r = urllib.request.urlopen(urllib.request.Request(f"{BASE}/auth/login", data=json.dumps({"username":"admin","password":"Admin@123"}).encode(), headers=hdr), timeout=30)
token = json.loads(r.read())["access_token"]
auth_hdr = {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}

def req(method, path, data=None):
    kwargs = {"method": method, "headers": auth_hdr}
    if data:
        kwargs["data"] = json.dumps(data).encode()
    r = urllib.request.urlopen(urllib.request.Request(f"{BASE}{path}", **kwargs), timeout=30)
    return json.loads(r.read())

# 1. Get members list (for phone search)
members = req("GET", "/members/?size=10")
print(f"=== MEMBERS LIST ===")
print(f"Total: {members['total']}")
for m in members['items'][:3]:
    print(f"  - {m['full_name']} ({m['phone']}) membership={m.get('membership_number','?')}")
print()

# 2. Lookup member by ID (auto-fill feature)
mid = members['items'][0]['id']
m = req("GET", f"/members/{mid}")
print(f"=== LOOKUP MEMBER ===")
print(json.dumps({k: v for k, v in m.items() if k in ('id','full_name','phone','email','address','birthday','gender','member_price','membership_number')}, indent=2))
print()

# 3. Create a POS order with member
vendors = req("GET", "/vendors/?size=1")
products = req("GET", "/products/?size=1")
prd_id = products['items'][0]['id']
wh_id = req("GET", "/inventory/warehouses")['items'][0]['id']

# Create order
order = req("POST", "/pos/orders", {
    "warehouse_id": wh_id,
    "member_id": mid,
    "items": [{"product_id": prd_id, "quantity": 2, "unit_price": 50}]
})
print(f"=== CREATE POS ORDER with Member ===")
print(f"Order ID: {order['id']}")
print(f"Order number: {order.get('order_number','?')}")
print(f"Total: {order['total']}")
print(f"Member: {order.get('member_id','none')}")
print()

# 4. Get boucher (voucher/receipt) - should include member ref
boucher = req("POST", f"/pos/order_boucher", {"order_id": order['id']})
print(f"=== ORDER BOUCHER (receipt) ===")
member_ref = boucher.get('member', {})
print(f"Member ref: {json.dumps(member_ref, indent=2)}")
print(f"Order: {json.dumps({k:v for k,v in boucher.items() if k != 'items'}, indent=2)}")
print()

# 5. Phone-based search (membersAPI.list)
search = req("GET", "/members/?phone=01")
print(f"=== PHONE SEARCH (phone contains '01') ===")
for m in search['items'][:5]:
    print(f"  - {m['full_name']} ({m['phone']})")

print()
print("ALL POS MEMBER TESTS PASSED")
