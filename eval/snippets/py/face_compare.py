import face_recognition
known = face_recognition.load_image_file("badge.jpg")
enc = face_recognition.face_encodings(known)[0]  #@ face
other = face_recognition.face_encodings(face_recognition.load_image_file("cam.jpg"))[0]  #@ face
print(face_recognition.compare_faces([enc], other))  #@ face log
