// Подключение Firebase 
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  getFirestore, collection, addDoc, updateDoc, deleteDoc, doc,
  onSnapshot, query, orderBy, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// конфиг из консоли Firebase
const firebaseConfig = {
  apiKey: "AIzaSyDV6UUe1zkGV2BEFAtYRy9X7UCbiMwPsa8",
  authDomain: "kursach-safarov-t-301ri.firebaseapp.com",
  projectId: "kursach-safarov-t-301ri",
  storageBucket: "kursach-safarov-t-301ri.firebasestorage.app",
  messagingSenderId: "432343499424",
  appId: "1:432343499424:web:cd2f9d5c1a4bfb6b7abfc5"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
// Email администратора
const ADMIN_EMAIL = "dobriytik40@gmail.com";

// Переменные 
let games = [];             // список игр пользователя
let currentFilter = "all";  // текущий фильтр: all, playing, completed, wishlist
let registerMode = false;   // true - форма регистрации, false - форма входа
let stopListening = null;   // функция для отписки от обновлений списка игр

// Элементы страницы
const authSection = document.querySelector("#auth-section");
const appSection = document.querySelector("#app-section");
const userBar = document.querySelector("#user-bar");
const userEmail = document.querySelector("#user-email");
const authForm = document.querySelector("#auth-form");
const authTitle = document.querySelector("#auth-title");
const authSubmit = document.querySelector("#auth-submit");
const authToggle = document.querySelector("#auth-toggle");
const authError = document.querySelector("#auth-error");
const logoutBtn = document.querySelector("#logout-btn");
const adminLink = document.querySelector("#admin-link");
const gameForm = document.querySelector("#game-form");
const gamesList = document.querySelector("#games");
const emptyText = document.querySelector("#empty");
const filterButtons = document.querySelectorAll("#filters button");

// Переключаем форму между входом и регистрацией
authToggle.addEventListener("click", function () {
  registerMode = !registerMode;
  if (registerMode) {
    authTitle.textContent = "Регистрация";
    authSubmit.textContent = "Зарегистрироваться";
    authToggle.textContent = "Уже есть аккаунт? Войти";
  } else {
    authTitle.textContent = "Вход";
    authSubmit.textContent = "Войти";
    authToggle.textContent = "Нет аккаунта? Зарегистрироваться";
  }
  authError.textContent = "";
});

// Отправка формы входа или регистрации
authForm.addEventListener("submit", async function (event) {
  event.preventDefault();
  const email = document.querySelector("#email").value;
  const password = document.querySelector("#password").value;

  try {
    if (registerMode) {
      await createUserWithEmailAndPassword(auth, email, password);
    } else {
      await signInWithEmailAndPassword(auth, email, password);
    }
    authForm.reset();
    authError.textContent = "";
  } catch (error) {
    authError.textContent = getAuthErrorText(error.code);
  }
});

// Выход из аккаунта
logoutBtn.addEventListener("click", function () {
  signOut(auth);
});

// у ошибок будет текст
function getAuthErrorText(code) {
  if (code === "auth/invalid-credential") return "Неверный email или пароль.";
  if (code === "auth/email-already-in-use") return "Этот email уже зарегистрирован.";
  if (code === "auth/weak-password") return "Пароль слишком короткий (от 6 символов).";
  if (code === "auth/invalid-email") return "Проверьте формат email.";
  return "Не удалось выполнить вход. Попробуйте ещё раз.";
}

// Приложение сообщит зашел пользователь или вышел
onAuthStateChanged(auth, function (user) {
  if (user) {
    authSection.hidden = true;
    appSection.hidden = false;
    userBar.hidden = false;
    userEmail.textContent = user.email;
    adminLink.hidden = (user.email !== ADMIN_EMAIL); // показываеn ссылку на админку только админу
    loadGames(user.uid);
  } else {
    authSection.hidden = false;
    appSection.hidden = true;
    userBar.hidden = true;
    if (stopListening) stopListening();
    games = [];
    renderGames();
  }
});

// Работа с базой

//подписываемся на игры пользователя, список обновляется сам
function loadGames(uid) {
  const gamesRef = collection(db, "users", uid, "games");
  const q = query(gamesRef, orderBy("createdAt", "desc"));

  stopListening = onSnapshot(q, function (snapshot) {
    games = [];
    snapshot.forEach(function (document) {
      const game = document.data();
      game.id = document.id; // добавляем id документа в объект игры
      games.push(game);
    });
    renderGames();
  });
}

//добавляем игру
gameForm.addEventListener("submit", async function (event) {
  event.preventDefault();
  const title = document.querySelector("#title").value.trim();
  const status = document.querySelector("#status").value;

  try {
    const gamesRef = collection(db, "users", auth.currentUser.uid, "games");
    await addDoc(gamesRef, {
      title: title,
      status: status,
      createdAt: serverTimestamp()
    });
    gameForm.reset();
  } catch (error) {
    alert("Не удалось добавить игру. Проверьте правила Firestore.");
  }
});

// меняем статус игры
async function changeStatus(gameId, newStatus) {
  try {
    const gameRef = doc(db, "users", auth.currentUser.uid, "games", gameId);
    await updateDoc(gameRef, { status: newStatus });
  } catch (error) {
    alert("Не удалось изменить статус.");
  }
}

// удаляем игру
async function deleteGame(gameId) {
  try {
    const gameRef = doc(db, "users", auth.currentUser.uid, "games", gameId);
    await deleteDoc(gameRef);
  } catch (error) {
    alert("Не удалось удалить игру.");
  }
}

// Фильтры 
filterButtons.forEach(function (button) {
  button.addEventListener("click", function () {
    currentFilter = button.dataset.filter;
    filterButtons.forEach(function (b) {
      b.classList.remove("active");
    });
    button.classList.add("active");
    renderGames();
  });
});

// Отображение 

// Показывает на странице игры, которые соответствуют выбранному фильтру
function renderGames() {
  gamesList.innerHTML = "";

  const visibleGames = [];
  for (let i = 0; i < games.length; i++) {
    if (currentFilter === "all" || games[i].status === currentFilter) {
      visibleGames.push(games[i]);
    }
  }

  emptyText.hidden = visibleGames.length > 0;

  for (let i = 0; i < visibleGames.length; i++) {
    gamesList.appendChild(createCard(visibleGames[i]));
  }
}

// Создаёт одну карточку игры
function createCard(game) {
  const card = document.createElement("div");
  card.className = "card " + game.status;

  const title = document.createElement("span");
  title.textContent = game.title;

  const select = document.createElement("select");
  select.appendChild(createOption("playing", "Играю", game.status));
  select.appendChild(createOption("completed", "Прошёл", game.status));
  select.appendChild(createOption("wishlist", "Хочу", game.status));
  select.addEventListener("change", function () {
    changeStatus(game.id, select.value);
  });

  const deleteBtn = document.createElement("button");
  deleteBtn.className = "delete-btn";
  deleteBtn.textContent = "Удалить";
  deleteBtn.addEventListener("click", function () {
    deleteGame(game.id);
  });

  card.appendChild(title);
  card.appendChild(select);
  card.appendChild(deleteBtn);
  return card;
}

// Создаёт элемент option для select, выбирает его, если статус совпадает
function createOption(value, text, currentStatus) {
  const option = document.createElement("option");
  option.value = value;
  option.textContent = text;
  option.selected = (value === currentStatus);
  return option;
}