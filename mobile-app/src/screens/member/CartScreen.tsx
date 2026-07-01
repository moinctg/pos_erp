import React, { useState, useEffect } from 'react'
import { View, Text, FlatList, TouchableOpacity, StyleSheet, Alert } from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'

export default function CartScreen({ navigation }: any) {
  const [items, setItems] = useState<any[]>([])
  const [member, setMember] = useState<any>(null)

  useEffect(() => {
    loadCart()
    AsyncStorage.getItem('member_data').then(d => d && setMember(JSON.parse(d)))
  }, [])

  const loadCart = async () => {
    const data = await AsyncStorage.getItem('cart')
    setItems(data ? JSON.parse(data) : [])
  }

  const updateQty = async (productId: string, delta: number) => {
    const updated = items.map(i => {
      if (i.product.id === productId) {
        const q = i.quantity + delta
        return q > 0 ? { ...i, quantity: q } : null
      }
      return i
    }).filter(Boolean)
    setItems(updated)
    await AsyncStorage.setItem('cart', JSON.stringify(updated))
  }

  const remove = async (productId: string) => {
    const updated = items.filter(i => i.product.id !== productId)
    setItems(updated)
    await AsyncStorage.setItem('cart', JSON.stringify(updated))
  }

  const subtotal = items.reduce((s, i) => s + i.quantity * (i.product.member_price || i.product.selling_price), 0)

  const checkout = async () => {
    const { storeAPI } = require('../../api/client')
    try {
      const payload = { items: items.map(i => ({ product_id: i.product.id, quantity: i.quantity, unit_price: i.product.member_price || i.product.selling_price })), delivery_method: 'pickup' }
      await storeAPI.orders.create(payload)
      await AsyncStorage.removeItem('cart')
      Alert.alert('Success', 'Order placed!', [{ text: 'OK', onPress: () => navigation.navigate('Orders') }])
    } catch (err: any) { Alert.alert('Error', err.response?.data?.detail || 'Checkout failed') }
  }

  return (
    <View style={styles.container}>
      <FlatList data={items} keyExtractor={i => i.product.id}
        ListEmptyComponent={<Text style={styles.empty}>Cart is empty</Text>}
        renderItem={({ item }) => {
          const price = item.product.member_price || item.product.selling_price
          return (
            <View style={styles.item}>
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{item.product.name}</Text>
                <Text style={styles.price}>৳{price.toLocaleString()}</Text>
              </View>
              <View style={styles.qtyRow}>
                <TouchableOpacity onPress={() => updateQty(item.product.id, -1)} style={styles.qtyBtn}><Text>-</Text></TouchableOpacity>
                <Text style={styles.qty}>{item.quantity}</Text>
                <TouchableOpacity onPress={() => updateQty(item.product.id, 1)} style={styles.qtyBtn}><Text>+</Text></TouchableOpacity>
              </View>
              <Text style={styles.total}>৳{(price * item.quantity).toLocaleString()}</Text>
              <TouchableOpacity onPress={() => remove(item.product.id)}><Text style={styles.remove}>✕</Text></TouchableOpacity>
            </View>
          )
        }} />
      {items.length > 0 && (
        <View style={styles.footer}>
          <Text style={styles.subtotal}>Total: ৳{subtotal.toLocaleString()}</Text>
          <TouchableOpacity style={styles.checkoutBtn} onPress={checkout}><Text style={styles.checkoutText}>Checkout</Text></TouchableOpacity>
        </View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc', padding: 12 },
  item: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 12, padding: 12, marginBottom: 8, gap: 8 },
  name: { fontSize: 14, fontWeight: '600' }, price: { fontSize: 13, color: '#2563eb' },
  qtyRow: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 8 },
  qtyBtn: { padding: 8 }, qty: { paddingHorizontal: 12, fontWeight: '600' },
  total: { fontWeight: '700', minWidth: 60, textAlign: 'right' },
  remove: { color: '#ef4444', fontSize: 18 },
  footer: { padding: 16, backgroundColor: '#fff', borderRadius: 16, marginTop: 8 },
  subtotal: { fontSize: 18, fontWeight: 'bold', textAlign: 'center', marginBottom: 12 },
  checkoutBtn: { backgroundColor: '#2563eb', padding: 16, borderRadius: 12, alignItems: 'center' },
  checkoutText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  empty: { textAlign: 'center', color: '#94a3b8', marginTop: 40 },
})
