/*
    WEB200 Final Project
    Emiliia Seit-Liumanova
    Purpose: Create pizza orders, calculate prices and sales tax,
    validate customer information, and submit orders using AJAX and JSON.
*/

const sizes = {
    Small: { base: 10, topping: 0.75 },
    Medium: { base: 14, topping: 1.00 },
    Large: { base: 18, topping: 1.50 }
};

const toppings = [
    "Extra cheese",
    "Mushrooms",
    "Bell peppers",
    "Onions",
    "Black olives",
    "Pineapple",
    "Spinach",
    "Tomatoes"
];

class Customer {
    constructor(name, address, phone, email) {
        this.name = name;
        this.address = address;
        this.phone = phone;
        this.email = email;
    }
}

class Pizza {
    constructor(size = "Medium") {
        this.size = size;
        this.toppings = [];
    }

    getPrice() {
        return sizes[this.size].base +
            this.toppings.length * sizes[this.size].topping;
    }
}

class Order {
    constructor() {
        this.customer = null;
        this.pizzas = [];
        this.comments = "";
    }

    getSubtotal() {
        return this.pizzas.reduce(
            (total, pizza) => total + pizza.getPrice(), 0
        );
    }

    getTax() {
        return Math.round(this.getSubtotal() * 10) / 100;
    }

    getTotal() {
        return this.getSubtotal() + this.getTax();
    }

    toJSON() {
        return {
            customer: this.customer,
            pizzas: this.pizzas.map(pizza => ({
                size: pizza.size,
                toppings: pizza.toppings,
                price: pizza.getPrice()
            })),
            comments: this.comments,
            subtotal: this.getSubtotal(),
            tax: this.getTax(),
            total: this.getTotal()
        };
    }
}

const order = new Order();
const form = document.getElementById("order-form");
const message = document.getElementById("message");

function formatMoney(amount) {
    return "$" + amount.toFixed(2);
}

function addPizza() {
    order.pizzas.push(new Pizza());
    displayPizzas();
}

function removePizza(index) {
    if (order.pizzas.length > 1) {
        order.pizzas.splice(index, 1);
        displayPizzas();
    }
}

function changeSize(index, size) {
    order.pizzas[index].size = size;
    displayPizzas();
}

function changeTopping(index, topping, checked) {
    const pizza = order.pizzas[index];

    if (checked) {
        if (!pizza.toppings.includes(topping)) {
            pizza.toppings.push(topping);
        }
    } else {
        pizza.toppings = pizza.toppings.filter(
            item => item !== topping
        );
    }

    updateSummary();
}

function displayPizzas() {
    const container = document.getElementById("pizza-list");
    container.innerHTML = "";

    order.pizzas.forEach((pizza, index) => {
        let html = `
            <div class="pizza-card">
                <div class="pizza-header">
                    <h3>Pizza ${index + 1}</h3>
                    <button type="button"
                        class="secondary"
                        onclick="removePizza(${index})"
                        ${order.pizzas.length === 1 ? "disabled" : ""}>
                        Remove
                    </button>
                </div>

                <fieldset>
                    <legend>Pizza size</legend>
                    <div class="options">
        `;

        for (const size in sizes) {
            html += `
                <label class="choice">
                    <input type="radio"
                        name="size-${index}"
                        value="${size}"
                        ${pizza.size === size ? "checked" : ""}
                        onchange="changeSize(${index}, '${size}')">

                    <span>
                        <strong>${size}</strong>
                        ${formatMoney(sizes[size].base)}
                    </span>
                </label>
            `;
        }

        html += `
                </div>
            </fieldset>

            <fieldset>
                <legend>
                    Toppings
                    (${formatMoney(sizes[pizza.size].topping)} each)
                </legend>

                <div class="options">
        `;

        toppings.forEach(topping => {
            html += `
                <label class="choice">
                    <input type="checkbox"
                        ${pizza.toppings.includes(topping) ? "checked" : ""}
                        onchange="changeTopping(${index},
                        '${topping}', this.checked)">

                    ${topping}
                </label>
            `;
        });

        html += `
                    </div>
                </fieldset>
            </div>
        `;

        container.innerHTML += html;
    });

    updateSummary();
}

function updateSummary() {
    const items = document.getElementById("order-items");
    items.innerHTML = "";

    order.pizzas.forEach((pizza, index) => {
        items.innerHTML += `
            <div class="order-item">
                <div class="item-row">
                    <strong>Pizza ${index + 1} - ${pizza.size}</strong>
                    <strong>
                        ${formatMoney(pizza.getPrice())}
                    </strong>
                </div>

                <p>
                    ${pizza.toppings.join(", ") || "No extra toppings"}
                </p>
            </div>
        `;
    });

    document.getElementById("count").textContent =
        order.pizzas.length;

    document.getElementById("subtotal").textContent =
        formatMoney(order.getSubtotal());

    document.getElementById("tax").textContent =
        formatMoney(order.getTax());

    document.getElementById("total").textContent =
        formatMoney(order.getTotal());

    message.textContent = "";
}

function validateCustomer() {
    const name = document.getElementById("name").value.trim();
    const address = document.getElementById("address").value.trim();
    const phone = document.getElementById("phone").value.trim();
    const email = document.getElementById("email").value.trim();

    if (!name || !address || !phone || !email) {
        throw new Error("Please complete all required fields.");
    }

    const phoneDigits = phone.replace(/\D/g, "");

    if (phoneDigits.length < 10 ||
        phoneDigits.length > 15 ||
        !/^[+\d\s().-]+$/.test(phone)) {
        throw new Error("Please enter a valid phone number.");
    }

    if (!document.getElementById("email").validity.valid) {
        throw new Error("Please enter a valid email address.");
    }

    return new Customer(name, address, phone, email);
}

async function prepareEndpoint() {
    if (!("serviceWorker" in navigator)) {
        throw new Error("Your browser does not support the demo order service.");
    }

    await navigator.serviceWorker.register("order-worker.js");
    await navigator.serviceWorker.ready;

    if (!navigator.serviceWorker.controller) {
        await new Promise((resolve, reject) => {
            const timer = setTimeout(() => {
                reject(new Error("Please reload the page and try again."));
            }, 8000);

            navigator.serviceWorker.addEventListener(
                "controllerchange",
                () => {
                    clearTimeout(timer);
                    resolve();
                },
                { once: true }
            );
        });
    }
}

async function submitOrder(event) {
    event.preventDefault();

    const submitButton =
        document.getElementById("submit-order");

    submitButton.disabled = true;

    try {
        order.customer = validateCustomer();

        order.comments = document
            .getElementById("comments").value.trim();

        if (order.pizzas.length === 0) {
            throw new Error("Please add at least one pizza.");
        }

        await prepareEndpoint();

        const response = await fetch("api/orders", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(order)
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.error || "Unable to submit order.");
        }

        message.className = "success";
        message.textContent =
            `Thank you, ${order.customer.name}! Your demo order was accepted.`;

    } catch (error) {
        message.className = "error";
        message.textContent = error.message;

    } finally {
        submitButton.disabled = false;
    }
}

document.getElementById("add-pizza")
    .addEventListener("click", addPizza);

form.addEventListener("submit", submitOrder);

addPizza();
