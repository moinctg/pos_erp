import React, { useState, useEffect } from 'react'
import { View, Text, FlatList, TouchableOpacity, TextInput, StyleSheet, ActivityIndicator, Image } from 'react-native'
import { storeAPI } from '../../api/client'

export default function HomeScreen({ navigation }: any) {
  const [products, setProducts] = useState<any[]>([])
  const [categories, setCategories] = useState<any[]>([])
  const [selectedCategory, setSelectedCategory] = useState('')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    storeAPI.products.categories().then(r => setCategories(r.data)).catch(() => {})
    loadProducts()
  }, [])

  const loadProducts = async (cat?: string) => {
    setLoading(true)
    try {
      const params: any = { limit: 50 }
      if (cat) params.category_id = cat
      const res = await storeAPI.products.list(params)
      setProducts(res.data)
    } catch { setProducts([]) }
    setLoading(false)
  }

  const filtered = products.filter(p => !search || p.name.toLowerCase().includes(search.toLowerCase()))

  return (
    <View style={styles.container}>
      <TextInput style={styles.search} placeholder="Search products..." value={search}
        onChangeText={setSearch} />

      <FlatList horizontal showsHorizontalScrollIndicator={false} style={styles.categories}
        data={categories} keyExtractor={c => c.id}
        renderItem={({ item }) => (
          <TouchableOpacity style={[styles.chip, selectedCategory === item.id && styles.chipActive]}
            onPress={() => { const next = selectedCategory === item.id ? '' : item.id; setSelectedCategory(next); loadProducts(next) }}>
            <Text style={[styles.chipText, selectedCategory === item.id && styles.chipTextActive]}>{item.name}</Text>
          </TouchableOpacity>
        )} />

      {loading ? <ActivityIndicator size="large" color="#2563eb" style={{ marginTop: 40 }} />
        : <FlatList numColumns={2} data={filtered} keyExtractor={p => p.id}
          contentContainerStyle={styles.grid}
          columnWrapperStyle={styles.row}
          ListEmptyComponent={<Text style={styles.empty}>No products found</Text>}
          renderItem={({ item }) => (
            <TouchableOpacity style={styles.card} onPress={() => navigation.navigate('ProductDetail', { product: item })}>
              <View style={styles.imagePlaceholder} />
              <Text style={styles.brand}>{item.brand_name || item.category_name}</Text>
              <Text style={styles.name} numberOfLines={2}>{item.name}</Text>
              <Text style={styles.price}>৳{(item.member_price || item.selling_price).toLocaleString()}</Text>
              {item.member_price && <Text style={styles.oldPrice}>৳{item.selling_price.toLocaleString()}</Text>}
            </TouchableOpacity>
          )} />}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc', padding: 12 },
  search: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 12, padding: 12, fontSize: 14, marginBottom: 12 },
  categories: { marginBottom: 12, maxHeight: 40 },
  chip: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, backgroundColor: '#fff', borderWidth: 1, borderColor: '#e2e8f0', marginRight: 8 },
  chipActive: { backgroundColor: '#2563eb', borderColor: '#2563eb' },
  chipText: { fontSize: 13, color: '#64748b' },
  chipTextActive: { color: '#fff' },
  grid: { paddingBottom: 20 },
  row: { justifyContent: 'space-between' },
  card: { backgroundColor: '#fff', borderRadius: 16, padding: 12, marginBottom: 12, width: '48%', shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 },
  imagePlaceholder: { aspectRatio: 1, backgroundColor: '#f1f5f9', borderRadius: 12, marginBottom: 8 },
  brand: { fontSize: 10, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: 0.5 },
  name: { fontSize: 14, fontWeight: '600', color: '#1e293b', marginTop: 2 },
  price: { fontSize: 16, fontWeight: 'bold', color: '#2563eb', marginTop: 4 },
  oldPrice: { fontSize: 12, color: '#94a3b8', textDecorationLine: 'line-through' },
  empty: { textAlign: 'center', color: '#94a3b8', marginTop: 40, fontSize: 16 },
})
