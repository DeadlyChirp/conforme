import dlib
detector = dlib.get_frontal_face_detector()  #@ face
boxes = detector(img, 1)
print(len(boxes))
