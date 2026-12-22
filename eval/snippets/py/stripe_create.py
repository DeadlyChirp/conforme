import stripe
stripe.Customer.create(email="a@example.org")
stripe.checkout.Session.create(mode="payment")
