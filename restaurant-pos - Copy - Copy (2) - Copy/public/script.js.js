let cart = [];

let total = 0;

let seniorDiscountApplied = false;

let discountAmount = 0;

const cashier = localStorage.getItem("cashier") || "Cashier";

document.getElementById("cashierName").innerText =
    "Cashier: " + cashier;

// PAYMENT METHOD

document.getElementById("paymentMethod")
.addEventListener("change", function(){

    const method = this.value;

    if(method === "CASH"){

        document.getElementById("cashSection")
        .style.display = "block";

        document.getElementById("gcashSection")
        .style.display = "none";

    } else {

        document.getElementById("cashSection")
        .style.display = "none";

        document.getElementById("gcashSection")
        .style.display = "block";
    }
});

// BUY ITEM

function buy(name, price){

    const existing = cart.find(item =>
        item.name === name
    );

    if(existing){

        existing.qty++;

    } else {

        cart.push({
            name:name,
            price:price,
            qty:1
        });
    }

    renderCart();
}

// RENDER CART

function renderCart(){

    const cartList =
        document.getElementById("cart");

    cartList.innerHTML = "";

    total = 0;

    cart.forEach((item,index)=>{

        total += item.price * item.qty;

        const li = document.createElement("li");

        li.innerHTML = `

        <b>${item.name}</b>
        - ₱${item.price}
        x ${item.qty}

        <button onclick="increaseQty(${index})">
        +
        </button>

        <button onclick="decreaseQty(${index})">
        -
        </button>

        `;

        cartList.appendChild(li);
    });

    let finalTotal = total;

    if(seniorDiscountApplied){

        discountAmount = total * 0.20;

        finalTotal = total - discountAmount;

        document.getElementById("discountStatus")
        .innerText =
        "20% Senior Discount Applied";
    }

    document.getElementById("total").innerText =
        "₱" + finalTotal.toFixed(2);
}

// INCREASE

function increaseQty(index){

    cart[index].qty++;

    renderCart();
}

// DECREASE

function decreaseQty(index){

    cart[index].qty--;

    if(cart[index].qty <= 0){

        cart.splice(index,1);
    }

    renderCart();
}

// APPLY SENIOR DISCOUNT

function applySeniorDiscount(){

    const seniorName =
        document.getElementById("seniorName")
        .value;

    const seniorId =
        document.getElementById("seniorId")
        .value;

    if(!seniorName || !seniorId){

        alert("Complete Senior Details");

        return;
    }

    seniorDiscountApplied = true;

    renderCart();
}

// CHECKOUT

async function checkoutWithCash(){

    if(cart.length === 0){

        alert("Cart Empty");

        return;
    }

    let finalTotal = total;

    if(seniorDiscountApplied){

        finalTotal = total - (total * 0.20);
    }

    const paymentMethod =
        document.getElementById("paymentMethod")
        .value;

    let paymentDetails = {};

    // CASH PAYMENT

    if(paymentMethod === "CASH"){

        const cash =
            parseFloat(
                document.getElementById("cash")
                .value
            );

        if(isNaN(cash)){

            alert("Enter Cash Amount");

            return;
        }

        if(cash < finalTotal){

            alert("Insufficient Cash");

            return;
        }

        const change = cash - finalTotal;

        document.getElementById("change")
        .innerText =
        "Change: ₱" + change.toFixed(2);

        paymentDetails.cash = cash;

        paymentDetails.change = change;

    } else {

        // GCASH PAYMENT

        const reference =
            document.getElementById(
                "referenceNumber"
            ).value;

        if(!reference){

            alert("Enter GCash Reference");

            return;
        }

        paymentDetails.reference = reference;
    }

    try{

        const response = await fetch(
            "/create-order",
            {

            method:"POST",

            headers:{
                "Content-Type":"application/json"
            },

            body:JSON.stringify({

                cashier:cashier,

                items:cart,

                total:finalTotal,

                originalTotal:total,

                discount:
                    seniorDiscountApplied
                    ? discountAmount
                    : 0,

                paymentMethod:paymentMethod,

                paymentDetails:
                    paymentDetails,

                senior:
                    seniorDiscountApplied
                    ? {
                        name:
                        document.getElementById(
                        "seniorName").value,

                        id:
                        document.getElementById(
                        "seniorId").value
                    }
                    : null,

                status:"PENDING",

                time:new Date()
                .toLocaleString()

            })
        });

        const result = await response.json();

        if(result.success){

            alert("ORDER SENT TO KITCHEN");

            // RESET

            cart = [];

            total = 0;

            seniorDiscountApplied = false;

            discountAmount = 0;

            document.getElementById(
                "discountStatus"
            ).innerText =
            "No Senior Discount";

            document.getElementById(
                "seniorName"
            ).value = "";

            document.getElementById(
                "seniorId"
            ).value = "";

            document.getElementById(
                "cash"
            ).value = "";

            document.getElementById(
                "referenceNumber"
            ).value = "";

            document.getElementById(
                "change"
            ).innerText =
            "Change: ₱0";

            renderCart();

        } else {

            alert("Checkout Failed");
        }

    } catch(error){

        console.log(error);

        alert("SERVER ERROR");
    }
}

// LOGOUT

function logout(){

    localStorage.removeItem("cashier");

    window.location.href = "index.html";
}

renderCart();