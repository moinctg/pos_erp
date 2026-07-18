from datetime import date


def birthday_welcome(name: str) -> str:
    return (
        f"Dear {name},\n\n"
        f"Happy Birthday from the POS ERP family! 🎂\n"
        f"Wishing you a wonderful year ahead.\n"
        f"Visit us to claim your special birthday gift!\n\n"
        f"- POS ERP Team"
    )


def renewal_reminder(name: str, days_overdue: int) -> str:
    return (
        f"Dear {name},\n\n"
        f"This is a reminder that your membership contribution "
        f"is {days_overdue} days overdue.\n"
        f"Please visit the cooperative to renew your membership "
        f"and continue enjoying member benefits.\n\n"
        f"- POS ERP Team"
    )


def welcome_new_member(name: str, membership_number: str) -> str:
    return (
        f"Welcome to POS ERP, {name}! 🎉\n\n"
        f"Your membership number is: {membership_number}\n"
        f"You can now enjoy exclusive member benefits, "
        f"including special discounts and credit facilities.\n\n"
        f"- POS ERP Team"
    )


def low_stock_alert(product_name: str, warehouse: str, current_qty: float) -> str:
    return (
        f"⚠️ Low Stock Alert\n\n"
        f"Product: {product_name}\n"
        f"Warehouse: {warehouse}\n"
        f"Current Stock: {current_qty}\n\n"
        f"Please arrange replenishment."
    )


def campaign_message(name: str, message: str) -> str:
    return f"Dear {name},\n\n{message}\n\n- POS ERP Team"


def order_confirmation(name: str, order_number: str, total: float, items_summary: str) -> str:
    return (
        f"Dear {name},\n\n"
        f"Your order #{order_number} has been placed successfully!\n\n"
        f"Items: {items_summary}\n"
        f"Total: ৳{total:,.2f}\n\n"
        f"We'll notify you once your payment is confirmed.\n\n"
        f"Thank you for shopping with us!\n"
        f"- POS ERP Team"
    )


def payment_success(name: str, order_number: str, amount: float, payment_method: str) -> str:
    return (
        f"Dear {name},\n\n"
        f"Payment confirmed for order #{order_number}!\n\n"
        f"Amount: ৳{amount:,.2f}\n"
        f"Method: {payment_method}\n"
        f"Status: PAID ✅\n\n"
        f"You can view your invoice in the app.\n\n"
        f"Thank you!\n"
        f"- POS ERP Team"
    )
