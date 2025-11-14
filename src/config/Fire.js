import firebase from 'firebase/compat/app';
import 'firebase/compat/auth';
import 'firebase/compat/database';
import 'firebase/compat/storage'


const config= {

//Simulasi

apiKey: "AIzaSyDWbGNQZ8iDYFoNdTaLWn72_p_wa0-m9Yg",
authDomain: "cpajak-proj.firebaseapp.com",
projectId: "cpajak-proj",
storageBucket: "cpajak-proj.firebasestorage.app",
messagingSenderId: "502801140877",
appId: "1:502801140877:web:860bee514152803da626c4",
databaseURL: "https://cpajak-proj-default-rtdb.asia-southeast1.firebasedatabase.app/",


}




const Fire = !firebase.apps.length ? firebase.initializeApp(config) : firebase.app();



export default Fire;