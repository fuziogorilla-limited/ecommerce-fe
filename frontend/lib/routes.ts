const routes = {
    auth: {
        signup: "/api/users/sign-up/",
        login: "/api/users/login/",
        refresh: "/api/users/refresh/",
        user: "/api/users/user/",
        changePassword: "/api/users/change-password/",
        forgotPassword: "/api/users/forgot-password/",
        verifyCode: "/api/users/verify-code/",
    },

    inventory: {
        transports: "/api/inventory/transport/",
        transport: (id: number) => `/api/inventory/transport/${id}/`,
        guestTransports: "/api/inventory/guest/transport/",
        // Admin - Categories
        categories: "/api/inventory/category/",
        category: (id: number) => `/api/inventory/category/${id}/`,

        // Admin - Colors
        colors: "/api/inventory/color/",
        color: (id: number) => `/api/inventory/color/${id}/`,

        // Admin - Sizes
        sizes: "/api/inventory/size/",
        size: (id: number) => `/api/inventory/size/${id}/`,

        // Admin - Products
        products: "/api/inventory/product/",
        product: (id: number) => `/api/inventory/product/${id}/`,

        // Admin - Product Variants
        productVariants: "/api/inventory/product/variant/",
        productVariant: (id: number) =>
            `/api/inventory/product/variant/${id}/`,

        // Guest / Public
        guestProducts: "/api/inventory/guest/product/",
        publicCategories: "/api/inventory/guest/category/",
        guestProductVariants: "/api/inventory/guest/product/variants/",
    },

    orders: {
        // Guest — cart
        createCart: "/api/orders/carts/",
        cartItems: (cartId: string) => `/api/orders/carts/${cartId}/items/`,
        cartDetail: (cartId: string) => `/api/orders/carts/${cartId}/`,

        // Guest — orders
        createOrder: "/api/orders/orders/",
        orderDetail: (orderNumber: string, token: string) =>
            `/api/orders/orders/${orderNumber}/?token=${encodeURIComponent(
                token
            )}`,
        adminOrders: "/api/orders/admin/orders/",
    },

    payments: {
        // Guest — M-Pesa STK push
        stkPush: "/api/payments/stk-push/",
    },

    supplier: {
        suppliers: "/api/users/supplier/",
        supplier: (id: number) => `/api/users/supplier/${id}/`,
    },
};

export default routes;