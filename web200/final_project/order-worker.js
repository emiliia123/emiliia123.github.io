/*
    WEB200 Final Project
    Purpose: Process JSON demo orders on GitHub Pages.
*/

self.addEventListener("install", event => {
    event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", event => {
    event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", event => {
    const url = new URL(event.request.url);

    if (
        event.request.method === "POST" &&
        url.pathname.endsWith("/api/orders")
    ) {
        event.respondWith(processOrder(event.request));
    }
});

async function processOrder(request) {
    try {
        const order = await request.json();

        if (
            !order.customer ||
            !order.customer.name ||
            !order.customer.address ||
            !order.customer.phone ||
            !order.customer.email
        ) {
            throw new Error("Customer information is missing.");
        }

        if (!Array.isArray(order.pizzas) ||
            order.pizzas.length === 0) {
            throw new Error("Please add at least one pizza.");
        }

        const sizes = {
            Small: { base: 10, topping: 0.75 },
            Medium: { base: 14, topping: 1.00 },
            Large: { base: 18, topping: 1.50 }
        };

        const allowedToppings = [
            "Extra cheese",
            "Mushrooms",
            "Bell peppers",
            "Onions",
            "Black olives",
            "Pineapple",
            "Spinach",
            "Tomatoes"
        ];

        let subtotal = 0;

        for (const pizza of order.pizzas) {
            if (
                !Object.hasOwn(sizes, pizza.size) ||
                !Array.isArray(pizza.toppings) ||
                pizza.toppings.some(
                    topping => !allowedToppings.includes(topping)
                ) ||
                new Set(pizza.toppings).size !== pizza.toppings.length
            ) {
                throw new Error("Invalid pizza selection.");
            }

            subtotal += sizes[pizza.size].base +
                pizza.toppings.length * sizes[pizza.size].topping;
        }

        const tax = Math.round(subtotal * 10) / 100;
        const total = subtotal + tax;

        if (
            !Number.isFinite(order.total) ||
            Math.abs(order.total - total) > 0.001
        ) {
            throw new Error("Incorrect order total.");
        }

        return new Response(
            JSON.stringify({
                success: true,
                message: "Demo order accepted successfully.",
                total: total
            }),
            {
                status: 201,
                headers: {
                    "Content-Type": "application/json"
                }
            }
        );

    } catch (error) {
        return new Response(
            JSON.stringify({
                success: false,
                error: error.message
            }),
            {
                status: 400,
                headers: {
                    "Content-Type": "application/json"
                }
            }
        );
    }
}
