import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  getFirestore, collectionGroup, getDocs, deleteDoc
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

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

const statusLabels = { playing: "Играю", completed: "Прошёл", wishlist: "Хочу" };

const deniedText = document.querySelector("#denied");
const adminSection = document.querySelector("#admin-section");
const statsText = document.querySelector("#stats");
const gamesList = document.querySelector("#admin-games");

let allGames = []; // игры всех пользователей

// Проверка что зашел именно админестратор
onAuthStateChanged(auth, function (user) {
  if (user && user.email === ADMIN_EMAIL) {
    deniedText.hidden = true;
    adminSection.hidden = false;
    loadAllGames();
  } else {
    deniedText.hidden = false;
    adminSection.hidden = true;
  }
});

// Загружаем игры из всех коллекций "games" всех пользователей
async function loadAllGames() {
  try {
    const snapshot = await getDocs(collectionGroup(db, "games"));
    allGames = [];
    snapshot.forEach(function (document) {
      const game = document.data();
      game.ref = document.ref;                  // нужен для удаления
      game.userId = document.ref.parent.parent.id; // владелец игры
      allGames.push(game);
    });
    renderAdmin();
  } catch (error) {
    statsText.textContent = "Не удалось загрузить данные. Проверьте правила Firestore.";
  }
}

// Удаление игры администратором
async function deleteGame(game) {
  try {
    await deleteDoc(game.ref);
    loadAllGames(); // обновляем список
  } catch (error) {
    alert("Не удалось удалить игру.");
  }
}

// Показывает статистику и список игр
function renderAdmin() {
  const users = [];
  let playing = 0, completed = 0, wishlist = 0;

  for (let i = 0; i < allGames.length; i++) {
    const g = allGames[i];
    if (!users.includes(g.userId)) users.push(g.userId);
    if (g.status === "playing") playing++;
    if (g.status === "completed") completed++;
    if (g.status === "wishlist") wishlist++;
  }

  statsText.textContent = "Игр: " + allGames.length + " | Пользователей: " + users.length +
    " | Играю: " + playing + " | Прошёл: " + completed + " | Хочу: " + wishlist;

  gamesList.innerHTML = "";
  for (let i = 0; i < allGames.length; i++) {
    gamesList.appendChild(createAdminCard(allGames[i]));
  }
}

// Создаёт карточку игры для админки
function createAdminCard(game) {
  const card = document.createElement("div");
  card.className = "card " + game.status;

  const title = document.createElement("span");
  title.textContent = game.title + " (" + statusLabels[game.status] + ") — пользователь " +
    game.userId.slice(0, 6);

  const deleteBtn = document.createElement("button");
  deleteBtn.className = "delete-btn";
  deleteBtn.textContent = "Удалить";
  deleteBtn.addEventListener("click", function () {
    deleteGame(game);
  });

  card.appendChild(title);
  card.appendChild(deleteBtn);
  return card;
}