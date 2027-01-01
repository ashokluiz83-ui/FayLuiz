import { createClient } from
    "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const SUPABASE_URL = "https://qsylwonaijbrvlaaraql.supabase.co";
const SUPABASE_KEY = "sb_publishable_z3CvraI58P0xbnKH-1Caxw_bqYSCBbU";

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

const STORAGE_BUCKET = "fayluiz-memories";
const MAX_MEMORY_FILE_SIZE = 50 * 1024 * 1024;

// ==================================================
// FAYLUIZ PERSISTENT MEMORY CACHE
// ==================================================

const MEMORY_CACHE_DB = "FayLuizMemoryCache";
const MEMORY_CACHE_VERSION = 1;
const MEMORY_CACHE_STORE = "media";

let memoryCacheDatabasePromise = null;

function openMemoryCache() {
    if (!("indexedDB" in window)) {
        return Promise.reject(
            new Error("IndexedDB is not supported by this browser.")
        );
    }

    if (memoryCacheDatabasePromise) {
        return memoryCacheDatabasePromise;
    }

    memoryCacheDatabasePromise = new Promise((resolve, reject) => {
        const request = indexedDB.open(
            MEMORY_CACHE_DB,
            MEMORY_CACHE_VERSION
        );

        request.onupgradeneeded = () => {
            const database = request.result;

            if (!database.objectStoreNames.contains(MEMORY_CACHE_STORE)) {
                database.createObjectStore(MEMORY_CACHE_STORE, {
                    keyPath: "path"
                });
            }
        };

        request.onsuccess = () => {
            resolve(request.result);
        };

        request.onerror = () => {
            memoryCacheDatabasePromise = null;
            reject(request.error);
        };

        request.onblocked = () => {
            memoryCacheDatabasePromise = null;
            reject(new Error("The memory cache database is blocked."));
        };
    });

    return memoryCacheDatabasePromise;
}

async function getCachedMemory(path) {
    const database = await openMemoryCache();

    return new Promise((resolve, reject) => {
        const transaction = database.transaction(
            MEMORY_CACHE_STORE,
            "readonly"
        );

        const request = transaction
            .objectStore(MEMORY_CACHE_STORE)
            .get(path);

        request.onsuccess = () => {
            resolve(request.result || null);
        };

        request.onerror = () => {
            reject(request.error);
        };
    });
}

async function saveCachedMemory(path, blob, mediaType) {
    const database = await openMemoryCache();

    return new Promise((resolve, reject) => {
        const transaction = database.transaction(
            MEMORY_CACHE_STORE,
            "readwrite"
        );

        transaction.objectStore(MEMORY_CACHE_STORE).put({
            path: path,
            blob: blob,
            mediaType: mediaType,
            savedAt: Date.now()
        });

        transaction.oncomplete = () => resolve(true);
        transaction.onerror = () => reject(transaction.error);
        transaction.onabort = () => reject(transaction.error);
    });
}

async function deleteCachedMemory(path) {
    try {
        const database = await openMemoryCache();

        return new Promise((resolve, reject) => {
            const transaction = database.transaction(
                MEMORY_CACHE_STORE,
                "readwrite"
            );

            transaction.objectStore(MEMORY_CACHE_STORE).delete(path);

            transaction.oncomplete = () => resolve(true);
            transaction.onerror = () => reject(transaction.error);
            transaction.onabort = () => reject(transaction.error);
        });

    } catch (error) {
        console.error("Could not delete cached memory:", error);
        return false;
    }
}
// ==================================================
// CONTROLLED MEMORY DOWNLOADS
// ==================================================

async function runMemoryTasks(items, worker, concurrency = 3) {
    let nextIndex = 0;

    const workerCount = Math.min(concurrency, items.length);

    const workers = Array.from(
        { length: workerCount },
        async () => {
            while (nextIndex < items.length) {
                const item = items[nextIndex];
                nextIndex++;

                try {
                    await worker(item);
                } catch (error) {
                    console.error(
                        "Memory download failed:",
                        error
                    );
                }
            }
        }
    );

    await Promise.all(workers);
}


// HTML ELEMENTS
const signupForm = document.getElementById("signupForm");
const loginForm = document.getElementById("loginForm");
const createCoupleForm = document.getElementById("createCoupleForm");
const joinCoupleForm = document.getElementById("joinCoupleForm");
const noteForm = document.getElementById("noteForm");
const memoryForm = document.getElementById("memoryForm");
const datePlanForm = document.getElementById("datePlanForm");
const surpriseForm = document.getElementById("surpriseForm");

const chatForm = document.getElementById("chatForm");
const chatInput = document.getElementById("chatInput");
const chatMessages = document.getElementById("chatMessages");
const chatMessageStatus = document.getElementById("chatMessageStatus");
const sendChatButton = document.getElementById("sendChatButton");

const authMessage = document.getElementById("authMessage");
const privateMessage = document.getElementById("privateMessage");
const notesMessage = document.getElementById("notesMessage");
const memoryMessage = document.getElementById("memoryMessage");
const datePlanMessage = document.getElementById("datePlanMessage");
const surprisesMessage = document.getElementById("surprisesMessage");

const accountSection = document.getElementById("accountSection");
const privateSpace = document.getElementById("privateSpace");

const coupleSetup = document.getElementById("coupleSetup");
const coupleDashboard = document.getElementById("coupleDashboard");

const notesList = document.getElementById("notesList");
const noteContent = document.getElementById("noteContent");
const saveNoteButton = document.getElementById("saveNoteButton");

const memoriesList = document.getElementById("memoriesList");
const memoryCaption = document.getElementById("memoryCaption");
const memoryImage = document.getElementById("memoryImage");
const saveMemoryButton = document.getElementById("saveMemoryButton");

const memoryViewer = document.getElementById("memoryViewer");
const memoryViewerImage = document.getElementById("memoryViewerImage");
const memoryViewerCaption = document.getElementById("memoryViewerCaption");
const closeMemoryViewer = document.getElementById("closeMemoryViewer");

const datePlansList = document.getElementById("datePlansList");
const planTitle = document.getElementById("planTitle");
const planDate = document.getElementById("planDate");
const planLocation = document.getElementById("planLocation");
const planNotes = document.getElementById("planNotes");
const saveDatePlanButton = document.getElementById("saveDatePlanButton");

const surprisesList = document.getElementById("surprisesList");
const surpriseTitle = document.getElementById("surpriseTitle");
const surpriseMessageInput = document.getElementById("surpriseMessage");
const surpriseRevealAt = document.getElementById("surpriseRevealAt");
const saveSurpriseButton = document.getElementById("saveSurpriseButton");

const logoutButton = document.getElementById("logoutButton");

let currentUser = null;
let currentCouple = null;

let surpriseRefreshTimer = null;
let chatRefreshTimer = null;
let chatLoading = false;
let lastFocusedMemoryImage = null;

// ==================================================
// MEMORY PHOTO VIEWER
// ==================================================

function openMemoryViewer(imageUrl, caption, sourceImage) {
    if (!memoryViewer || !memoryViewerImage || !memoryViewerCaption) {
        return;
    }

    lastFocusedMemoryImage = sourceImage || null;

    memoryViewerImage.src = imageUrl;
    memoryViewerImage.alt = caption || "Our special memory";
    memoryViewerCaption.textContent =
        caption || "A beautiful moment together. Γ¥ñ∩╕Å";

    memoryViewer.classList.remove("hidden");
    document.body.style.overflow = "hidden";

    if (closeMemoryViewer) {
        closeMemoryViewer.focus();
    }
}

function closeMemoryPhotoViewer() {
    if (!memoryViewer || !memoryViewerImage) {
        return;
    }

    memoryViewer.classList.add("hidden");
    memoryViewerImage.src = "";
    memoryViewerCaption.textContent = "";
    document.body.style.overflow = "";

    if (lastFocusedMemoryImage && document.contains(lastFocusedMemoryImage)) {
        lastFocusedMemoryImage.focus();
    }

    lastFocusedMemoryImage = null;
}

if (closeMemoryViewer) {
    closeMemoryViewer.addEventListener("click", closeMemoryPhotoViewer);
}

if (memoryViewer) {
    memoryViewer.addEventListener("click", (event) => {
        if (event.target === memoryViewer) {
            closeMemoryPhotoViewer();
        }
    });
}

document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" &&
        memoryViewer &&
        !memoryViewer.classList.contains("hidden")) {
        closeMemoryPhotoViewer();
    }
});

// ==================================================
// RELATIONSHIP COUNTER
// ==================================================

function updateRelationshipCounter() {
    const startDate = new Date("2025-09-10T00:00:00");
    const today = new Date();

    const days = Math.floor(
        (today.getTime() - startDate.getTime()) /
        (1000 * 60 * 60 * 24)
    );

    document.getElementById("daysTogether").textContent = days;
}

updateRelationshipCounter();

// ==================================================
// GENERAL HELPERS
// ==================================================

function showMessage(element, message, isError = false) {
    if (!element) return;

    element.textContent = message;
    element.classList.remove("hidden", "error");

    if (isError) {
        element.classList.add("error");
    }
}

function hideMessage(element) {
    if (!element) return;

    element.textContent = "";
    element.classList.add("hidden");
    element.classList.remove("error");
}

function getLocalDateTimeValue(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    const hours = String(date.getHours()).padStart(2, "0");
    const minutes = String(date.getMinutes()).padStart(2, "0");

    return `${year}-${month}-${day}T${hours}:${minutes}`;
}

function updateSurpriseDateMinimum() {
    surpriseRevealAt.min = getLocalDateTimeValue();
}

updateSurpriseDateMinimum();

// ==================================================
// LOGGED OUT INTERFACE
// ==================================================

function showLoggedOut() {
    closeMemoryPhotoViewer();
    currentUser = null;
    currentCouple = null;

    if (surpriseRefreshTimer) {
        clearInterval(surpriseRefreshTimer);
        surpriseRefreshTimer = null;
    }

    if (chatRefreshTimer) {
        clearInterval(chatRefreshTimer);
        chatRefreshTimer = null;
    }

    accountSection.classList.remove("hidden");
    privateSpace.classList.add("hidden");
    logoutButton.classList.add("hidden");

    hideMessage(authMessage);
    hideMessage(privateMessage);
    hideMessage(notesMessage);
    hideMessage(memoryMessage);
    hideMessage(datePlanMessage);
    hideMessage(surprisesMessage);
    hideMessage(chatMessageStatus);

    notesList.replaceChildren();
    memoriesList.replaceChildren();
    datePlansList.replaceChildren();
    surprisesList.replaceChildren();

    if (chatMessages) {
        chatMessages.replaceChildren();
    }

    chatLoading = false;
}

// ==================================================
// LOGGED IN INTERFACE
// ==================================================

async function showLoggedIn(user) {
    currentUser = user;

    accountSection.classList.add("hidden");
    privateSpace.classList.remove("hidden");
    logoutButton.classList.remove("hidden");

    document.getElementById("signedInEmail").textContent =
        user.email || "Signed in";

    document.getElementById("welcomeHeading").textContent =
        "Welcome to your little world Γ¥ñ∩╕Å";

    hideMessage(privateMessage);

    await loadCouple();
}

// ==================================================
// FIND THE USER'S COUPLE SPACE
// ==================================================

async function loadCouple() {
    closeMemoryPhotoViewer();
    coupleSetup.classList.add("hidden");
    coupleDashboard.classList.add("hidden");

    currentCouple = null;

    if (surpriseRefreshTimer) {
        clearInterval(surpriseRefreshTimer);
        surpriseRefreshTimer = null;
    }

    if (chatRefreshTimer) {
        clearInterval(chatRefreshTimer);
        chatRefreshTimer = null;
    }

    chatLoading = false;

    notesList.replaceChildren();
    memoriesList.replaceChildren();
    datePlansList.replaceChildren();
    surprisesList.replaceChildren();

    if (chatMessages) {
        chatMessages.replaceChildren();
    }

    hideMessage(notesMessage);
    hideMessage(memoryMessage);
    hideMessage(datePlanMessage);
    hideMessage(surprisesMessage);
    hideMessage(chatMessageStatus);

    try {
        const { data: membership, error: membershipError } =
            await supabase
                .from("couple_members")
                .select("couple_id")
                .eq("user_id", currentUser.id)
                .maybeSingle();

        if (membershipError) {
            throw membershipError;
        }

        if (!membership) {
            coupleSetup.classList.remove("hidden");
            return;
        }

        const { data: couple, error: coupleError } =
            await supabase
                .from("couples")
                .select("id, name, invite_code")
                .eq("id", membership.couple_id)
                .single();

        if (coupleError) {
            throw coupleError;
        }

        currentCouple = couple;

        document.getElementById("coupleNameDisplay").textContent =
            couple.name;

        document.getElementById("inviteCodeDisplay").textContent =
            couple.invite_code;

        coupleDashboard.classList.remove("hidden");

        await loadNotes();
        await loadMemories();
        await loadDatePlans();
        await loadSurprises();
        await loadChatMessages();

        surpriseRefreshTimer = setInterval(() => {
            if (currentUser && currentCouple) {
                loadSurprises();
            }
        }, 60000);

        chatRefreshTimer = setInterval(() => {
            if (currentUser && currentCouple) {
                loadChatMessages();
            }
        }, 5000);

    } catch (error) {
        showMessage(
            privateMessage,
            "Could not load your shared space: " + error.message,
            true
        );
    }
}

// ==================================================

// ==================================================
// LOVE NOTES ΓÇö CREATE, EDIT, LOAD AND DELETE
// ==================================================

let editingNoteId = null;

// CREATE A LOVE NOTE
noteForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    hideMessage(notesMessage);

    if (!currentUser || !currentCouple) {
        showMessage(
            notesMessage,
            "Please sign in and join your shared space first.",
            true
        );
        return;
    }

    const content = noteContent.value.trim();

    if (!content) {
        showMessage(
            notesMessage,
            "Please write something before sending your note.",
            true
        );
        return;
    }

    saveNoteButton.disabled = true;
    saveNoteButton.textContent = "Sending...";

    try {
        const { error } = await supabase
            .from("notes")
            .insert({
                couple_id: currentCouple.id,
                user_id: currentUser.id,
                content: content
            });

        if (error) throw error;

        noteForm.reset();

        showMessage(
            notesMessage,
            "Your love note has been sent successfully! Γ¥ñ∩╕Å"
        );

        await loadNotes();

    } catch (error) {
        showMessage(
            notesMessage,
            "Could not send your love note: " + error.message,
            true
        );

    } finally {
        saveNoteButton.disabled = false;
        saveNoteButton.textContent = "Send Love Note ΓÖÑ";
    }
});


// LOAD LOVE NOTES
async function loadNotes() {
    if (!currentUser || !currentCouple) return;

    notesList.replaceChildren();

    const loadingMessage = document.createElement("p");
    loadingMessage.className = "empty-notes";
    loadingMessage.textContent = "Loading your love notes...";

    notesList.appendChild(loadingMessage);

    try {
        const { data: notes, error } = await supabase
            .from("notes")
            .select("id, user_id, content, created_at")
            .eq("couple_id", currentCouple.id)
            .order("created_at", { ascending: false });

        if (error) throw error;

        notesList.replaceChildren();

        if (!notes || notes.length === 0) {
            const emptyMessage = document.createElement("p");
            emptyMessage.className = "empty-notes";
            emptyMessage.textContent =
                "No love notes yet. Be the first to leave a sweet message! Γ¥ñ∩╕Å";

            notesList.appendChild(emptyMessage);
            return;
        }

        notes.forEach((note) => {
            const noteCard = document.createElement("article");
            noteCard.className = "note-item";

            const noteHeader = document.createElement("div");
            noteHeader.className = "note-meta";

            const author = document.createElement("strong");
            author.className = "note-author";

            author.textContent =
                note.user_id === currentUser.id
                    ? "You Γ¥ñ∩╕Å"
                    : "Your partner Γ¥ñ∩╕Å";

            const date = document.createElement("time");
            date.className = "note-date";

            const createdDate = new Date(note.created_at);

            date.dateTime = createdDate.toISOString();
            date.textContent = createdDate.toLocaleString();

            const message = document.createElement("p");
            message.className = "note-content";
            message.textContent = note.content;

            noteHeader.appendChild(author);
            noteHeader.appendChild(date);

            noteCard.appendChild(noteHeader);
            noteCard.appendChild(message);

            // ONLY THE AUTHOR CAN EDIT OR DELETE THEIR NOTE
            if (note.user_id === currentUser.id) {

                const actions = document.createElement("div");
                actions.className = "note-actions";

                const editButton = document.createElement("button");
                editButton.type = "button";
                editButton.className = "edit-note-button";
                editButton.textContent = "Edit my note";

                editButton.addEventListener("click", () => {
                    showNoteEditor(note, noteCard);
                });

                const deleteButton = document.createElement("button");
                deleteButton.type = "button";
                deleteButton.className = "delete-note-button";
                deleteButton.textContent = "Delete my note";

                deleteButton.addEventListener("click", async () => {
                    await deleteNote(note.id);
                });

                actions.appendChild(editButton);
                actions.appendChild(deleteButton);

                noteCard.appendChild(actions);
            }

            notesList.appendChild(noteCard);
        });

    } catch (error) {
        notesList.replaceChildren();

        showMessage(
            notesMessage,
            "Could not load your notes: " + error.message,
            true
        );
    }
}


// SHOW THE NOTE EDITOR
function showNoteEditor(note, noteCard) {
    if (!currentUser || note.user_id !== currentUser.id) {
        showMessage(
            notesMessage,
            "You can only edit notes you created.",
            true
        );
        return;
    }

    if (editingNoteId !== null) {
        showMessage(
            notesMessage,
            "Please finish or cancel your current edit first.",
            true
        );
        return;
    }

    editingNoteId = note.id;

    const editor = document.createElement("div");
    editor.className = "note-editor";

    const label = document.createElement("label");
    label.textContent = "Edit your love note";

    const textarea = document.createElement("textarea");
    textarea.className = "edit-note-input";
    textarea.value = note.content;
    textarea.maxLength = 2000;
    textarea.rows = 5;
    textarea.required = true;

    const buttons = document.createElement("div");
    buttons.className = "note-edit-actions";

    const saveButton = document.createElement("button");
    saveButton.type = "button";
    saveButton.className = "save-note-edit-button";
    saveButton.textContent = "Save Changes Γ¥ñ∩╕Å";

    const cancelButton = document.createElement("button");
    cancelButton.type = "button";
    cancelButton.className = "cancel-note-edit-button";
    cancelButton.textContent = "Cancel";

    saveButton.addEventListener("click", async () => {
        await updateNote(note.id, textarea.value, saveButton, cancelButton);
    });

    cancelButton.addEventListener("click", () => {
        editingNoteId = null;
        loadNotes();
    });

    buttons.appendChild(saveButton);
    buttons.appendChild(cancelButton);

    editor.appendChild(label);
    editor.appendChild(textarea);
    editor.appendChild(buttons);

    noteCard.appendChild(editor);

    textarea.focus();
}


// SAVE CHANGES TO AN EXISTING NOTE
async function updateNote(noteId, newContent, saveButton, cancelButton) {
    if (!currentUser || !currentCouple) return;

    const content = newContent.trim();

    if (!content) {
        showMessage(
            notesMessage,
            "Your love note cannot be empty.",
            true
        );
        return;
    }

    if (content.length > 2000) {
        showMessage(
            notesMessage,
            "Your note is too long. Maximum length is 2,000 characters.",
            true
        );
        return;
    }

    hideMessage(notesMessage);

    saveButton.disabled = true;
    cancelButton.disabled = true;
    saveButton.textContent = "Saving...";

    try {
        const { data, error } = await supabase
            .from("notes")
            .update({
                content: content
            })
            .eq("id", noteId)
            .eq("user_id", currentUser.id)
            .eq("couple_id", currentCouple.id)
            .select("id");

        if (error) throw error;

        if (!data || data.length === 0) {
            throw new Error(
                "The note could not be updated. Check that you own this note."
            );
        }

        editingNoteId = null;

        showMessage(
            notesMessage,
            "Your love note has been updated successfully! Γ¥ñ∩╕Å"
        );

        await loadNotes();

    } catch (error) {
        showMessage(
            notesMessage,
            "Could not update your note: " + error.message,
            true
        );

        saveButton.disabled = false;
        cancelButton.disabled = false;
        saveButton.textContent = "Save Changes Γ¥ñ∩╕Å";
    }
}


// DELETE A LOVE NOTE
async function deleteNote(noteId) {
    if (!currentUser || !currentCouple) return;

    const confirmed = window.confirm(
        "Are you sure you want to delete this love note?"
    );

    if (!confirmed) return;

    hideMessage(notesMessage);

    try {
        const { error } = await supabase
            .from("notes")
            .delete()
            .eq("id", noteId)
            .eq("user_id", currentUser.id)
            .eq("couple_id", currentCouple.id);

        if (error) throw error;

        showMessage(
            notesMessage,
            "Your love note has been deleted."
        );

        await loadNotes();

    } catch (error) {
        showMessage(
            notesMessage,
            "Could not delete your note: " + error.message,
            true
        );
    }
}

// PRIVATE CHAT
// ==================================================

async function loadChatMessages() {
    if (!currentUser || !currentCouple || !chatMessages) return;

    if (chatLoading) return;

    chatLoading = true;

    const wasNearBottom =
        chatMessages.scrollHeight -
        chatMessages.scrollTop -
        chatMessages.clientHeight < 100;

    try {
        const { data: messages, error } = await supabase
            .from("messages")
            .select("id, sender_id, content, created_at")
            .eq("couple_id", currentCouple.id)
            .order("created_at", { ascending: false })
            .limit(100);

        if (error) throw error;

        chatMessages.replaceChildren();

        if (!messages || messages.length === 0) {
            const emptyMessage = document.createElement("p");
            emptyMessage.className = "empty-notes";
            emptyMessage.textContent =
                "Your conversation starts here. Send your first message! Γ¥ñ∩╕Å";

            chatMessages.appendChild(emptyMessage);
            return;
        }

        messages.reverse();

        messages.forEach((message) => {
            const isMine = message.sender_id === currentUser.id;

            const bubble = document.createElement("article");
            bubble.className = isMine
                ? "chat-message own-message"
                : "chat-message";

            const author = document.createElement("span");
            author.className = "chat-message-author";
            author.textContent = isMine ? "You Γ¥ñ∩╕Å" : "Your partner Γ¥ñ∩╕Å";

            const content = document.createElement("p");
            content.className = "chat-message-content";
            content.textContent = message.content;

            const time = document.createElement("time");
            time.className = "chat-message-time";

            const createdDate = new Date(message.created_at);

            if (!Number.isNaN(createdDate.getTime())) {
                time.dateTime = createdDate.toISOString();
                time.textContent = createdDate.toLocaleString([], {
                    dateStyle: "short",
                    timeStyle: "short"
                });
            } else {
                time.textContent = "";
            }

            bubble.appendChild(author);
            bubble.appendChild(content);
            bubble.appendChild(time);

            chatMessages.appendChild(bubble);
        });

        if (wasNearBottom) {
            chatMessages.scrollTop = chatMessages.scrollHeight;
        }

        hideMessage(chatMessageStatus);

    } catch (error) {
        showMessage(
            chatMessageStatus,
            "Could not load your messages: " + error.message,
            true
        );
    } finally {
        chatLoading = false;
    }
}

// SEND A CHAT MESSAGE
if (chatForm) {
    chatForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        hideMessage(chatMessageStatus);

        if (!currentUser || !currentCouple) {
            showMessage(
                chatMessageStatus,
                "Please sign in and join your shared space first.",
                true
            );
            return;
        }

        const content = chatInput.value.trim();

        if (!content) {
            showMessage(
                chatMessageStatus,
                "Please type a message before sending.",
                true
            );
            return;
        }

        if (content.length > 5000) {
            showMessage(
                chatMessageStatus,
                "Your message is too long. Maximum length is 5,000 characters.",
                true
            );
            return;
        }

        sendChatButton.disabled = true;
        sendChatButton.textContent = "Sending...";

        try {
            const { error } = await supabase
                .from("messages")
                .insert({
                    couple_id: currentCouple.id,
                    sender_id: currentUser.id,
                    content: content
                });

            if (error) throw error;

            chatForm.reset();

            await loadChatMessages();

        } catch (error) {
            showMessage(
                chatMessageStatus,
                "Could not send your message: " + error.message,
                true
            );
        } finally {
            sendChatButton.disabled = false;
            sendChatButton.textContent = "Send Message Γ¥ñ∩╕Å";
        }
    });
}
// ==================================================
// MEMORIES ΓÇö MULTIPLE PHOTOS, VIDEOS AND AUDIO
// ==================================================

const MEMORY_FILE_EXTENSIONS = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "video/mp4": "mp4",
    "video/webm": "webm",
    "video/quicktime": "mov",
    "audio/mpeg": "mp3",
    "audio/wav": "wav",
    "audio/mp4": "m4a",
    "audio/ogg": "ogg"
};

function validateMemoryFile(file) {
    if (!file) {
        throw new Error("Please choose at least one photo, video or audio file.");
    }

    if (!MEMORY_FILE_EXTENSIONS[file.type]) {
        throw new Error(
            `"${file.name}" has an unsupported file type. Choose JPG, PNG, WebP, MP4, WebM, MOV, MP3, WAV, M4A or OGG.`
        );
    }

    if (file.size > MAX_MEMORY_FILE_SIZE) {
        throw new Error(
            `"${file.name}" is too large. Maximum file size is 50 MB per file.`
        );
    }
}

function getMemoryMediaType(mimeType) {
    if (mimeType.startsWith("image/")) {
        return "photo";
    }

    if (mimeType.startsWith("video/")) {
        return "video";
    }

    if (mimeType.startsWith("audio/")) {
        return "audio";
    }

    throw new Error("This media type is not supported.");
}

memoryForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    hideMessage(memoryMessage);

    if (!currentUser || !currentCouple) {
        showMessage(
            memoryMessage,
            "Please sign in and join your shared space first.",
            true
        );
        return;
    }

    const files = Array.from(memoryImage.files || []);
    const caption = memoryCaption.value.trim();

    if (files.length === 0) {
        showMessage(
            memoryMessage,
            "Please select at least one photo, video or audio file.",
            true
        );
        return;
    }

    try {
        files.forEach((file) => validateMemoryFile(file));
    } catch (error) {
        showMessage(
            memoryMessage,
            error.message,
            true
        );
        return;
    }

    saveMemoryButton.disabled = true;
    saveMemoryButton.textContent = `Saving ${files.length} memories...`;

    const uploadedPaths = [];
    const memoryRecords = [];

    try {
        for (let index = 0; index < files.length; index++) {
            const file = files[index];

            showMessage(
                memoryMessage,
                `Uploading memory ${index + 1} of ${files.length}...`
            );

            const extension = MEMORY_FILE_EXTENSIONS[file.type];

            const uniqueName =
                crypto.randomUUID() + "." + extension;

            const imagePath =
                currentCouple.id + "/" +
                currentUser.id + "/" +
                uniqueName;

            const { error: uploadError } = await supabase.storage
                .from(STORAGE_BUCKET)
                .upload(imagePath, file, {
                    contentType: file.type,
                    upsert: false
                });

            if (uploadError) {
                throw uploadError;
            }

            uploadedPaths.push(imagePath);

            memoryRecords.push({
                couple_id: currentCouple.id,
                user_id: currentUser.id,
                caption: caption,
                image_path: imagePath,
                media_type: getMemoryMediaType(file.type)
            });
        }

        showMessage(
            memoryMessage,
            "Saving your memories..."
        );

        const { error: databaseError } = await supabase
            .from("memories")
            .insert(memoryRecords);

        if (databaseError) {
            throw databaseError;
        }

        memoryForm.reset();

        showMessage(
            memoryMessage,
            `All ${files.length} memories have been saved successfully! Γ¥ñ∩╕Å`
        );

        await loadMemories();

    } catch (error) {
        if (uploadedPaths.length > 0) {
            const { error: cleanupError } = await supabase.storage
                .from(STORAGE_BUCKET)
                .remove(uploadedPaths);

            if (cleanupError) {
                console.error(
                    "Could not remove uploaded files after the error:",
                    cleanupError
                );
            }
        }

        showMessage(
            memoryMessage,
            "Could not save your memories: " + error.message,
            true
        );

    } finally {
        saveMemoryButton.disabled = false;
        saveMemoryButton.textContent = "Save Our Memory Γ¥ñ∩╕Å";
    }
});

async function loadMemories() {
    if (!currentUser || !currentCouple) return;

    memoriesList.replaceChildren();

    const loadingMessage = document.createElement("p");
    loadingMessage.className = "empty-notes";
    loadingMessage.textContent = "Loading your memories...";
    memoriesList.appendChild(loadingMessage);

    try {
        const { data: memories, error } = await supabase
            .from("memories")
            .select(
                "id, user_id, caption, image_path, media_type, created_at"
            )
            .eq("couple_id", currentCouple.id)
            .order("created_at", { ascending: false });

        if (error) throw error;

        memoriesList.replaceChildren();

        if (!memories || memories.length === 0) {
            const emptyMessage = document.createElement("p");
            emptyMessage.className = "empty-notes";
            emptyMessage.textContent =
                "No memories yet. Save your first special moment! ❤️";

            memoriesList.appendChild(emptyMessage);
            return;
        }

        const mediaElements = [];

        // CREATE ALL MEMORY CARDS FIRST
        for (const memory of memories) {
            const card = document.createElement("article");
            card.className = "memory-card";

            const mediaType = memory.media_type || "photo";

            const badge = document.createElement("span");
            badge.className = "memory-type-badge";

            if (mediaType === "video") {
                badge.textContent = "🎬 VIDEO";
            } else if (mediaType === "audio") {
                badge.textContent = "🎵 AUDIO";
            } else {
                badge.textContent = "📸 PHOTO";
            }

            card.appendChild(badge);

            let mediaElement;

            if (mediaType === "video") {
                mediaElement = document.createElement("video");

                mediaElement.className = "memory-video";
                mediaElement.controls = true;
                mediaElement.playsInline = true;
                mediaElement.preload = "auto";

                mediaElement.setAttribute(
                    "aria-label",
                    memory.caption || "Our special video memory"
                );

            } else if (mediaType === "audio") {
                mediaElement = document.createElement("audio");

                mediaElement.className = "memory-audio";
                mediaElement.controls = true;
                mediaElement.preload = "auto";

                mediaElement.setAttribute(
                    "aria-label",
                    memory.caption || "Our special audio memory"
                );

            } else {
                mediaElement = document.createElement("img");

                mediaElement.className = "memory-image";
                mediaElement.alt =
                    memory.caption || "A special FayLuiz memory";

                mediaElement.loading = "lazy";
                mediaElement.decoding = "async";
                mediaElement.tabIndex = 0;
                mediaElement.setAttribute("role", "button");

                mediaElement.setAttribute(
                    "aria-label",
                    "Open memory: " +
                    (memory.caption || "A beautiful moment together")
                );
            }

            mediaElement.setAttribute("aria-busy", "true");

            let currentMediaUrl = "";

            if (mediaType === "photo") {
                const viewerCaption =
                    memory.caption || "A beautiful moment together. ❤️";

                mediaElement.addEventListener("click", () => {
                    if (!currentMediaUrl) return;

                    openMemoryViewer(
                        currentMediaUrl,
                        viewerCaption,
                        mediaElement
                    );
                });

                mediaElement.addEventListener("keydown", (event) => {
                    if (
                        event.key === "Enter" ||
                        event.key === " "
                    ) {
                        event.preventDefault();

                        if (!currentMediaUrl) return;

                        openMemoryViewer(
                            currentMediaUrl,
                            viewerCaption,
                            mediaElement
                        );
                    }
                });
            }

            card.appendChild(mediaElement);

            // MEMORY DETAILS
            const details = document.createElement("div");
            details.className = "memory-details";

            const author = document.createElement("p");
            author.className = "memory-author";

            author.textContent =
                memory.user_id === currentUser.id
                    ? "Saved by you ❤️"
                    : "Saved by your partner ❤️";

            const caption = document.createElement("p");
            caption.className = "memory-caption";

            caption.textContent =
                memory.caption || "A beautiful moment together. ❤️";

            const date = document.createElement("time");
            date.className = "memory-date";

            const createdDate = new Date(memory.created_at);

            if (!Number.isNaN(createdDate.getTime())) {
                date.dateTime = createdDate.toISOString();
                date.textContent = createdDate.toLocaleString();
            }

            details.appendChild(author);
            details.appendChild(caption);
            details.appendChild(date);

            if (memory.user_id === currentUser.id) {
                const deleteButton = document.createElement("button");

                deleteButton.type = "button";
                deleteButton.className = "delete-memory-button";
                deleteButton.textContent = "Delete my memory";

                deleteButton.addEventListener("click", async () => {
                    await deleteMemory(
                        memory.id,
                        memory.image_path
                    );
                });

                details.appendChild(deleteButton);
            }

            card.appendChild(details);
            memoriesList.appendChild(card);

            mediaElements.push({
                memory: memory,
                element: mediaElement,
                setUrl: (url) => {
                    currentMediaUrl = url;
                }
            });
        }

        // LOAD CACHED FILES AND DOWNLOAD NEW FILES
        // ONLY THREE FILES ARE PROCESSED AT A TIME.

        await runMemoryTasks(
            mediaElements,
            async (item) => {
                const memory = item.memory;
                const mediaElement = item.element;

                let mediaUrl = "";
                let signedUrl = "";

                // FIRST: CHECK LOCAL CACHE
                try {
                    const cached = await getCachedMemory(
                        memory.image_path
                    );

                    if (cached && cached.blob) {
                        mediaUrl = URL.createObjectURL(cached.blob);
                    }

                } catch (cacheError) {
                    console.warn(
                        "Could not read cached memory:",
                        cacheError
                    );
                }

                // SECOND: DOWNLOAD ONLY IF NOT CACHED
                if (!mediaUrl) {
                    const { data: signedMedia, error: signedError } =
                        await supabase.storage
                            .from(STORAGE_BUCKET)
                            .createSignedUrl(
                                memory.image_path,
                                3600
                            );

                    if (signedError) throw signedError;

                    signedUrl = signedMedia.signedUrl;
                    mediaUrl = signedUrl;

                    try {
                        const response = await fetch(signedUrl);

                        if (!response.ok) {
                            throw new Error(
                                "Could not download media file."
                            );
                        }

                        const blob = await response.blob();

                        // SAVE THE ACTUAL MEDIA FILE
                        try {
                            await saveCachedMemory(
                                memory.image_path,
                                blob,
                                memory.media_type || "photo"
                            );

                        } catch (saveError) {
                            console.warn(
                                "Could not save media to local cache:",
                                saveError
                            );
                        }

                        // DISPLAY THE DOWNLOADED FILE
                        mediaUrl = URL.createObjectURL(blob);

                    } catch (downloadError) {
                        console.warn(
                            "Using direct media URL instead:",
                            downloadError
                        );

                        // FALL BACK TO SUPABASE URL
                        mediaUrl = signedUrl;
                    }
                }

                if (!mediaUrl) {
                    throw new Error("No media URL is available.");
                }

                item.setUrl(mediaUrl);

                mediaElement.src = mediaUrl;
                mediaElement.removeAttribute("aria-busy");

                if (
                    mediaElement.tagName === "VIDEO" ||
                    mediaElement.tagName === "AUDIO"
                ) {
                    mediaElement.load();
                }
            },
            3
        );

    } catch (error) {
        memoriesList.replaceChildren();

        showMessage(
            memoryMessage,
            "Could not load your memories: " + error.message,
            true
        );
    }
}

async function deleteMemory(memoryId, imagePath) {
    if (!currentUser || !currentCouple) return;

    const confirmed = window.confirm(
        "Are you sure you want to delete this memory and its media file?"
    );

    if (!confirmed) return;

    hideMessage(memoryMessage);

    try {
        const { error: databaseError } = await supabase
            .from("memories")
            .delete()
            .eq("id", memoryId)
            .eq("user_id", currentUser.id)
            .eq("couple_id", currentCouple.id);

        if (databaseError) throw databaseError;

        const { error: storageError } = await supabase.storage
            .from(STORAGE_BUCKET)
            .remove([imagePath]);

        if (storageError) throw storageError;
        
        await deleteCachedMemory(imagePath);

        showMessage(memoryMessage, "Your memory has been deleted.");

        await loadMemories();

    } catch (error) {
        showMessage(
            memoryMessage,
            "Could not completely delete your memory: " + error.message,
            true
        );

        await loadMemories();
    }
}
// ==================================================
// DATE PLANNER
// ==================================================

datePlanForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    hideMessage(datePlanMessage);

    if (!currentUser || !currentCouple) {
        showMessage(
            datePlanMessage,
            "Please sign in and join your shared space first.",
            true
        );
        return;
    }

    const title = planTitle.value.trim();
    const selectedDate = planDate.value;
    const location = planLocation.value.trim();
    const notes = planNotes.value.trim();

    if (!title || !selectedDate) {
        showMessage(
            datePlanMessage,
            "Please enter a title and choose a date and time.",
            true
        );
        return;
    }

    const dateObject = new Date(selectedDate);

    if (Number.isNaN(dateObject.getTime())) {
        showMessage(
            datePlanMessage,
            "Please choose a valid date and time.",
            true
        );
        return;
    }

    saveDatePlanButton.disabled = true;
    saveDatePlanButton.textContent = "Saving your plan...";

    try {
        const { error } = await supabase
            .from("date_plans")
            .insert({
                couple_id: currentCouple.id,
                user_id: currentUser.id,
                title: title,
                plan_date: dateObject.toISOString(),
                location: location,
                notes: notes
            });

        if (error) throw error;

        datePlanForm.reset();

        showMessage(
            datePlanMessage,
            "Your date plan has been saved successfully! Γ¥ñ∩╕Å"
        );

        await loadDatePlans();

    } catch (error) {
        showMessage(
            datePlanMessage,
            "Could not save your date plan: " + error.message,
            true
        );

    } finally {
        saveDatePlanButton.disabled = false;
        saveDatePlanButton.textContent = "Save Our Date Γ¥ñ∩╕Å";
    }
});

async function loadDatePlans() {
    if (!currentUser || !currentCouple) return;

    datePlansList.replaceChildren();

    const loadingMessage = document.createElement("p");
    loadingMessage.className = "empty-notes";
    loadingMessage.textContent = "Loading your upcoming plans...";
    datePlansList.appendChild(loadingMessage);

    try {
        const { data: plans, error } = await supabase
            .from("date_plans")
            .select(
                "id, user_id, title, plan_date, location, notes, created_at"
            )
            .eq("couple_id", currentCouple.id)
            .order("plan_date", { ascending: true });

        if (error) throw error;

        datePlansList.replaceChildren();

        if (!plans || plans.length === 0) {
            const emptyMessage = document.createElement("p");
            emptyMessage.className = "empty-notes";
            emptyMessage.textContent =
                "No date plans yet. Let's plan our first special moment! Γ¥ñ∩╕Å";

            datePlansList.appendChild(emptyMessage);
            return;
        }

        plans.forEach((plan) => {
            const card = document.createElement("article");
            card.className = "date-plan-card";

            const title = document.createElement("h3");
            title.className = "date-plan-title";
            title.textContent = plan.title;

            const date = document.createElement("time");
            date.className = "date-plan-date";

            const planDateObject = new Date(plan.plan_date);
            date.dateTime = planDateObject.toISOString();
            date.textContent = planDateObject.toLocaleString([], {
                weekday: "long",
                year: "numeric",
                month: "long",
                day: "numeric",
                hour: "numeric",
                minute: "2-digit"
            });

            const author = document.createElement("p");
            author.className = "date-plan-author";
            author.textContent =
                plan.user_id === currentUser.id
                    ? "Planned by you Γ¥ñ∩╕Å"
                    : "Planned by your partner Γ¥ñ∩╕Å";

            card.appendChild(title);
            card.appendChild(date);
            card.appendChild(author);

            if (plan.location) {
                const location = document.createElement("p");
                location.className = "date-plan-location";
                location.textContent = "≡ƒôì " + plan.location;
                card.appendChild(location);
            }

            if (plan.notes) {
                const notes = document.createElement("p");
                notes.className = "date-plan-notes";
                notes.textContent = plan.notes;
                card.appendChild(notes);
            }

            if (plan.user_id === currentUser.id) {
                const deleteButton = document.createElement("button");
                deleteButton.type = "button";
                deleteButton.className = "delete-plan-button";
                deleteButton.textContent = "Delete my plan";

                deleteButton.addEventListener("click", async () => {
                    await deleteDatePlan(plan.id);
                });

                card.appendChild(deleteButton);
            }

            datePlansList.appendChild(card);
        });

    } catch (error) {
        datePlansList.replaceChildren();

        showMessage(
            datePlanMessage,
            "Could not load your date plans: " + error.message,
            true
        );
    }
}

async function deleteDatePlan(planId) {
    if (!currentUser || !currentCouple) return;

    const confirmed = window.confirm(
        "Are you sure you want to delete this date plan?"
    );

    if (!confirmed) return;

    hideMessage(datePlanMessage);

    try {
        const { error } = await supabase
            .from("date_plans")
            .delete()
            .eq("id", planId)
            .eq("user_id", currentUser.id)
            .eq("couple_id", currentCouple.id);

        if (error) throw error;

        showMessage(datePlanMessage, "Your date plan has been deleted.");

        await loadDatePlans();

    } catch (error) {
        showMessage(
            datePlanMessage,
            "Could not delete your date plan: " + error.message,
            true
        );
    }
}

// ==================================================
// SURPRISES
// ==================================================

// CREATE A SECRET SURPRISE
surpriseForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    hideMessage(surprisesMessage);

    if (!currentUser || !currentCouple) {
        showMessage(
            surprisesMessage,
            "Please sign in and join your shared space first.",
            true
        );
        return;
    }

    const title = surpriseTitle.value.trim();
    const message = surpriseMessageInput.value.trim();
    const selectedRevealTime = surpriseRevealAt.value;

    if (!title || !message || !selectedRevealTime) {
        showMessage(
            surprisesMessage,
            "Please complete the title, message and reveal date.",
            true
        );
        return;
    }

    const revealDate = new Date(selectedRevealTime);

    if (Number.isNaN(revealDate.getTime())) {
        showMessage(
            surprisesMessage,
            "Please choose a valid reveal date and time.",
            true
        );
        return;
    }

    if (revealDate.getTime() <= Date.now()) {
        showMessage(
            surprisesMessage,
            "Choose a reveal date and time in the future.",
            true
        );
        return;
    }

    saveSurpriseButton.disabled = true;
    saveSurpriseButton.textContent = "Creating your surprise...";

    try {
        const { error } = await supabase
            .from("surprises")
            .insert({
                couple_id: currentCouple.id,
                user_id: currentUser.id,
                title: title,
                message: message,
                reveal_at: revealDate.toISOString()
            });

        if (error) throw error;

        surpriseForm.reset();
        updateSurpriseDateMinimum();

        showMessage(
            surprisesMessage,
            "Your secret surprise has been created! Keep it special. Γ¥ñ∩╕Å"
        );

        await loadSurprises();

    } catch (error) {
        showMessage(
            surprisesMessage,
            "Could not create your surprise: " + error.message,
            true
        );

    } finally {
        saveSurpriseButton.disabled = false;
        saveSurpriseButton.textContent = "Create My Surprise ≡ƒÄü";
    }
});

// LOAD SURPRISES
async function loadSurprises() {
    if (!currentUser || !currentCouple) return;

    surprisesList.replaceChildren();

    const loadingMessage = document.createElement("p");
    loadingMessage.className = "empty-notes";
    loadingMessage.textContent = "Checking for your surprises...";
    surprisesList.appendChild(loadingMessage);

    try {
        const { data: surprises, error } = await supabase
            .from("surprises")
            .select(
                "id, user_id, title, message, reveal_at, created_at"
            )
            .eq("couple_id", currentCouple.id)
            .order("reveal_at", { ascending: true });

        if (error) throw error;

        surprisesList.replaceChildren();

        if (!surprises || surprises.length === 0) {
            const emptyMessage = document.createElement("p");
            emptyMessage.className = "empty-notes";
            emptyMessage.textContent =
                "No surprises yet. Create a little happiness for your partner! ≡ƒÄü";

            surprisesList.appendChild(emptyMessage);
            return;
        }

        surprises.forEach((surprise) => {
            const card = document.createElement("article");
            card.className = "surprise-card";

            const title = document.createElement("h3");
            title.className = "surprise-title";
            title.textContent = surprise.title;

            const author = document.createElement("p");
            author.className = "surprise-author";

            const revealDate = new Date(surprise.reveal_at);
            const isMine = surprise.user_id === currentUser.id;
            const isRevealed = revealDate.getTime() <= Date.now();

            const date = document.createElement("time");
            date.className = "surprise-date";
            date.dateTime = revealDate.toISOString();
            date.textContent =
                "≡ƒÄü Reveal time: " + revealDate.toLocaleString();

            if (isMine) {
                author.textContent = isRevealed
                    ? "Your surprise Γ¥ñ∩╕Å"
                    : "Your secret surprise ΓÇö hidden from your partner until reveal time ≡ƒöÆ";
            } else {
                author.textContent = "A surprise from your partner Γ¥ñ∩╕Å";
            }

            card.appendChild(title);
            card.appendChild(author);
            card.appendChild(date);

            const message = document.createElement("p");
            message.className = "surprise-content";
            message.textContent = surprise.message;

            if (!isMine || isRevealed) {
                const revealedLabel = document.createElement("p");
                revealedLabel.className = "surprise-revealed-label";
                revealedLabel.textContent = isMine
                    ? "Your surprise is ready! Γ¥ñ∩╕Å"
                    : "Your partner has a surprise for you! ≡ƒÆ¥";

                card.appendChild(revealedLabel);
                card.appendChild(message);

            } else {
                const hiddenLabel = document.createElement("p");
                hiddenLabel.className = "surprise-hidden-label";
                hiddenLabel.textContent =
                    "Only you can see this message before the reveal time. Your partner will see it afterwards. ≡ƒñ½";

                card.appendChild(hiddenLabel);
                card.appendChild(message);
            }

            if (isMine) {
                const deleteButton = document.createElement("button");
                deleteButton.type = "button";
                deleteButton.className = "delete-surprise-button";
                deleteButton.textContent = "Delete my surprise";

                deleteButton.addEventListener("click", async () => {
                    await deleteSurprise(surprise.id);
                });

                card.appendChild(deleteButton);
            }

            surprisesList.appendChild(card);
        });

    } catch (error) {
        surprisesList.replaceChildren();

        showMessage(
            surprisesMessage,
            "Could not load your surprises: " + error.message,
            true
        );
    }
}

// DELETE YOUR OWN SURPRISE
async function deleteSurprise(surpriseId) {
    if (!currentUser || !currentCouple) return;

    const confirmed = window.confirm(
        "Are you sure you want to delete this surprise?"
    );

    if (!confirmed) return;

    hideMessage(surprisesMessage);

    try {
        const { error } = await supabase
            .from("surprises")
            .delete()
            .eq("id", surpriseId)
            .eq("user_id", currentUser.id)
            .eq("couple_id", currentCouple.id);

        if (error) throw error;

        showMessage(
            surprisesMessage,
            "Your surprise has been deleted."
        );

        await loadSurprises();

    } catch (error) {
        showMessage(
            surprisesMessage,
            "Could not delete your surprise: " + error.message,
            true
        );
    }
}
// ==================================================

// ==================================================
// ACCOUNT AND SHARED SPACE
// ==================================================

// SIGN UP
signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    hideMessage(authMessage);

    const email = document.getElementById("signupEmail").value.trim();
    const password = document.getElementById("signupPassword").value;

    if (!email || !password) {
        showMessage(
            authMessage,
            "Please enter your email address and password.",
            true
        );
        return;
    }

    if (password.length < 8) {
        showMessage(
            authMessage,
            "Your password must contain at least 8 characters.",
            true
        );
        return;
    }

    const submitButton = signupForm.querySelector(
        'button[type="submit"]'
    );

    submitButton.disabled = true;
    submitButton.textContent = "Creating your account...";

    try {
        const { data, error } = await supabase.auth.signUp({
            email: email,
            password: password
        });

        if (error) throw error;

        signupForm.reset();

        if (data.session && data.user) {
            showMessage(
                authMessage,
                "Your account has been created successfully! Welcome to FayLuiz."
            );
        } else {
            showMessage(
                authMessage,
                "Your account has been created. Please check your email for a confirmation link before signing in."
            );
        }

    } catch (error) {
        showMessage(
            authMessage,
            "Could not create your account: " + error.message,
            true
        );

    } finally {
        submitButton.disabled = false;
        submitButton.textContent = "Create account";
    }
});


// LOGIN
loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    hideMessage(authMessage);

    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;

    if (!email || !password) {
        showMessage(
            authMessage,
            "Please enter your email address and password.",
            true
        );
        return;
    }

    const submitButton = loginForm.querySelector(
        'button[type="submit"]'
    );

    submitButton.disabled = true;
    submitButton.textContent = "Signing you in...";

    try {
        const { error } = await supabase.auth.signInWithPassword({
            email: email,
            password: password
        });

        if (error) throw error;

        loginForm.reset();

        showMessage(
            authMessage,
            "Welcome back to FayLuiz!"
        );

    } catch (error) {
        showMessage(
            authMessage,
            "Could not sign you in: " + error.message,
            true
        );

    } finally {
        submitButton.disabled = false;
        submitButton.textContent = "Come on in";
    }
});


// CREATE A SHARED COUPLE SPACE
createCoupleForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    hideMessage(privateMessage);

    if (!currentUser) {
        showMessage(
            privateMessage,
            "Please sign in before creating your shared space.",
            true
        );
        return;
    }

    const coupleName = document
        .getElementById("coupleName")
        .value.trim();

    if (!coupleName) {
        showMessage(
            privateMessage,
            "Please give your shared space a name.",
            true
        );
        return;
    }

    const submitButton = createCoupleForm.querySelector(
        'button[type="submit"]'
    );

    submitButton.disabled = true;
    submitButton.textContent = "Creating your space...";

    try {
        // USE THE SECURE DATABASE FUNCTION
        const { data, error } = await supabase.rpc(
            "create_couple",
            {
                p_name: coupleName
            }
        );

        if (error) throw error;

        if (!data || !data[0] || !data[0].couple_id) {
            throw new Error(
                "The shared space was not returned by the database."
            );
        }

        // LOAD THE NEWLY CREATED COUPLE
        await loadCouple();

        createCoupleForm.reset();

        showMessage(
            privateMessage,
            "Your shared space has been created successfully! Share the invitation code with your partner."
        );

    } catch (error) {
        showMessage(
            privateMessage,
            "Could not create your shared space: " + error.message,
            true
        );

    } finally {
        submitButton.disabled = false;
        submitButton.textContent = "Create our space";
    }
});


// JOIN AN EXISTING COUPLE SPACE
joinCoupleForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    hideMessage(privateMessage);

    if (!currentUser) {
        showMessage(
            privateMessage,
            "Please sign in before joining a shared space.",
            true
        );
        return;
    }

    const inviteCode = document
        .getElementById("inviteCode")
        .value.trim()
        .toUpperCase();

    if (inviteCode.length !== 16) {
        showMessage(
            privateMessage,
            "Please enter the complete 16-character invitation code.",
            true
        );
        return;
    }

    const submitButton = joinCoupleForm.querySelector(
        'button[type="submit"]'
    );

    submitButton.disabled = true;
    submitButton.textContent = "Joining your space...";

    try {
        // USE THE SECURE DATABASE FUNCTION
        const { data, error } = await supabase.rpc(
            "join_couple",
            {
                p_invite_code: inviteCode
            }
        );

        if (error) throw error;

        if (!data) {
            throw new Error(
                "The database did not confirm the shared space."
            );
        }

        // LOAD THE JOINED COUPLE
        await loadCouple();

        joinCoupleForm.reset();

        showMessage(
            privateMessage,
            "You have successfully joined your partner's shared space!"
        );

    } catch (error) {
        showMessage(
            privateMessage,
            "Could not join the shared space: " + error.message,
            true
        );

    } finally {
        submitButton.disabled = false;
        submitButton.textContent = "Join our space";
    }
});


// COPY INVITATION CODE
const copyInviteButton = document.getElementById("copyInviteButton");

if (copyInviteButton) {
    copyInviteButton.addEventListener("click", async () => {
        if (!currentCouple || !currentCouple.invite_code) {
            showMessage(
                privateMessage,
                "No invitation code is available.",
                true
            );
            return;
        }

        try {
            await navigator.clipboard.writeText(
                currentCouple.invite_code
            );

            copyInviteButton.textContent = "Copied successfully!";

            setTimeout(() => {
                copyInviteButton.textContent = "Copy invitation code";
            }, 2500);

        } catch (error) {
            showMessage(
                privateMessage,
                "Could not copy the invitation code. Please copy it manually.",
                true
            );
        }
    });
}


// SIGN OUT
logoutButton.addEventListener("click", async () => {
    logoutButton.disabled = true;
    logoutButton.textContent = "Signing out...";

    try {
        const { error } = await supabase.auth.signOut();

        if (error) throw error;

        showLoggedOut();

    } catch (error) {
        showMessage(
            privateMessage,
            "Could not sign out: " + error.message,
            true
        );

    } finally {
        logoutButton.disabled = false;
        logoutButton.textContent = "Sign out";
    }
});


// ==================================================
// INITIALISE THE APP
// ==================================================

async function initialiseApp() {
    try {
        const { data, error } = await supabase.auth.getSession();

        if (error) throw error;

        if (data.session && data.session.user) {
            await showLoggedIn(data.session.user);
        } else {
            showLoggedOut();
        }

    } catch (error) {
        console.error("FayLuiz initialisation error:", error);

        showLoggedOut();

        showMessage(
            authMessage,
            "Could not initialise FayLuiz: " + error.message,
            true
        );
    }
}


// LISTEN FOR LOGIN, LOGOUT AND SESSION CHANGES
supabase.auth.onAuthStateChange((event, session) => {
    if (event === "SIGNED_IN" && session && session.user) {
        setTimeout(() => {
            if (currentUser?.id !== session.user.id) {
                showLoggedIn(session.user);
            }
        }, 0);

    } else if (event === "SIGNED_OUT") {
        showLoggedOut();
    }
});


// ==================================================
// SERVICE WORKER - PROGRESSIVE WEB APP
// ==================================================

if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
        navigator.serviceWorker
            .register("./sw.js")
            .then((registration) => {
                console.log(
                    "FayLuiz service worker registered:",
                    registration.scope
                );
            })
            .catch((error) => {
                console.error(
                    "FayLuiz service worker registration failed:",
                    error
                );
            });
    });
}


// START FAYLUIZ
initialiseApp();
