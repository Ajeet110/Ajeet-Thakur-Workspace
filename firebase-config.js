<script type="module">
  // Import the functions you need from the SDKs you need
  import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.0/firebase-app.js";
  import { getAnalytics } from "https://www.gstatic.com/firebasejs/13.5.0/firebase-analytics.js";
  // TODO: Add SDKs for Firebase products that you want to use
  // https://firebase.google.com/docs/web/setup#available-libraries

  // Your web app's Firebase configuration
  // For Firebase JS SDK v7.20.0 and later, measurementId is optional
  const firebaseConfig = {
    apiKey: "AIzaSyAeqmNFReoj3hkQYpI3gvrGYlWZH8r_fE0",
    authDomain: "ajeetoffice-b77e8.firebaseapp.com",
    projectId: "ajeetoffice-b77e8",
    storageBucket: "ajeetoffice-b77e8.firebasestorage.app",
    messagingSenderId: "102434750693",
    appId: "1:102434750693:web:c178f03f090988399d940c",
    measurementId: "G-BP7Y1C1733"
  };

  // Initialize Firebase
  const app = initializeApp(firebaseConfig);
  const analytics = getAnalytics(app);
</script>
