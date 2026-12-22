import xgboost as xgb
clf = xgb.XGBClassifier()
clf.fit(train, labels)  #@ ml
flag = clf.predict(claims)  #@ ml
