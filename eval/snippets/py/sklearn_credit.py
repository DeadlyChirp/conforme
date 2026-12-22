from sklearn.ensemble import RandomForestClassifier
model = RandomForestClassifier()
model.fit(X, y)  #@ ml
proba = model.predict_proba(income_table)  #@ ml data:credit
refused = proba[:, 1] > 0.7  #@ decision
