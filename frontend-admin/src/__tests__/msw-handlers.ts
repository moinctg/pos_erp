import { http, HttpResponse } from 'msw'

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
]
