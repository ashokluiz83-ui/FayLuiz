
import { createClient } from
    "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const SUPABASE_URL = "https://qsylwonaijbrvlaaraql.supabase.co";
const SUPABASE_KEY = "sb_publishable_z3CvraI58P0xbnKH-1Caxw_bqYSCBbU";

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

const STORAGE_BUCKET = "fayluiz-memories";
const MAX_MEMORY_FILE_SIZE = 50 * 1024 * 1024;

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
        caption || "A beautiful moment together. ❤️";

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
        "Welcome to your little world ❤️";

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
// LOVE NOTES
// ==================================================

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
            "Your love note has been sent successfully! ❤️"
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
        saveNoteButton.textContent = "Send Love Note ♥";
    }
});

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
                "No love notes yet. Be the first to leave a sweet message! ❤️";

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
                    ? "You ❤️"
                    : "Your partner ❤️";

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

            if (note.user_id === currentUser.id) {
                const deleteButton = document.createElement("button");
                deleteButton.type = "button";
                deleteButton.className = "delete-note-button";
                deleteButton.textContent = "Delete my note";

                deleteButton.addEventListener("click", async () => {
                    await deleteNote(note.id);
                });

                noteCard.appendChild(deleteButton);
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

        showMessage(notesMessage, "Your love note has been deleted.");

        await loadNotes();

    } catch (error) {
        showMessage(
            notesMessage,
            "Could not delete your note: " + error.message,
            true
        );
    }
}

// ==================================================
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
                "Your conversation starts here. Send your first message! ❤️";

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
            author.textContent = isMine ? "You ❤️" : "Your partner ❤️";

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
            sendChatButton.textContent = "Send Message ❤️";
        }
    });
}

// ==================================================
// MEMORIES — MULTIPLE PHOTOS, VIDEOS AND AUDIO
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

    // Validate every file before uploading anything.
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
        // Upload files one at a time.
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

        // Save all memory records together.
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
            `All ${files.length} memories have been saved successfully! ❤️`
        );

        await loadMemories();

    } catch (error) {
        // Remove uploaded files if the batch could not be saved.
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
        saveMemoryButton.textContent = "Save Our Memory ❤️";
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

        for (const memory of memories) {
            const { data: signedMedia, error: mediaError } =
                await supabase.storage
                    .from(STORAGE_BUCKET)
                    .createSignedUrl(memory.image_path, 3600);

            if (mediaError) {
                console.error(
                    "Could not load a memory file:",
                    mediaError
                );
                continue;
            }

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

            if (mediaType === "video") {
                const video = document.createElement("video");

                video.className = "memory-video";
                video.src = signedMedia.signedUrl;
                video.controls = true;
                video.playsInline = true;
                video.preload = "metadata";

                video.setAttribute(
                    "aria-label",
                    memory.caption || "Our special video memory"
                );

                card.appendChild(video);

            } else if (mediaType === "audio") {
                const audio = document.createElement("audio");

                audio.className = "memory-audio";
                audio.src = signedMedia.signedUrl;
                audio.controls = true;
                audio.preload = "metadata";

                audio.setAttribute(
                    "aria-label",
                    memory.caption || "Our special audio memory"
                );

                card.appendChild(audio);

            } else {
                const image = document.createElement("img");

                image.className = "memory-image";
                image.src = signedMedia.signedUrl;
                image.alt = memory.caption || "A special FayLuiz memory";
                image.loading = "lazy";
                image.tabIndex = 0;
                image.setAttribute("role", "button");

                image.setAttribute(
                    "aria-label",
                    "Open memory: " +
                    (memory.caption || "A beautiful moment together")
                );

                const viewerCaption =
                    memory.caption || "A beautiful moment together. ❤️";

                image.addEventListener("click", () => {
                    openMemoryViewer(
                        signedMedia.signedUrl,
                        viewerCaption,
                        image
                    );
                });

                image.addEventListener("keydown", (event) => {
                    if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();

                        openMemoryViewer(
                            signedMedia.signedUrl,
                            viewerCaption,
                            image
                        );
                    }
                });

                card.appendChild(image);
            }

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
            } else {
                date.textContent = "";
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
        }

        if (memoriesList.children.length === 0) {
            const emptyMessage = document.createElement("p");
            emptyMessage.className = "empty-notes";
            emptyMessage.textContent =
                "Your memories could not be displayed. Please refresh and try again.";

            memoriesList.appendChild(emptyMessage);
        }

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
            "Your date plan has been saved successfully! ❤️"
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
        saveDatePlanButton.textContent = "Save Our Date ❤️";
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
                "No date plans yet. Let's plan our first special moment! ❤️";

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
                    ? "Planned by you ❤️"
                    : "Planned by your partner ❤️";

            card.appendChild(title);
            card.appendChild(date);
            card.appendChild(author);

            if (plan.location) {
                const location = document.createElement("p");
                location.className = "date-plan-location";
                location.textContent = "📍 " + plan.location;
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
                content: message,
                reveal_at: revealDate.toISOString()
            });

        if (error) throw error;

        surpriseForm.reset();
        updateSurpriseDateMinimum();

        showMessage(
            surprisesMessage,
            "Your secret surprise has been created! Keep it special. ❤️"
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
        saveSurpriseButton.textContent = "Create My Surprise 🎁";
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
                "id, user_id, title, content, reveal_at, created_at"
            )
            .eq("couple_id", currentCouple.id)
            .order("reveal_at", { ascending: true });

        if (error) throw error;

        surprisesList.replaceChildren();

        if (!surprises || surprises.length === 0) {
            const emptyMessage = document.createElement("p");
            emptyMessage.className = "empty-notes";
            emptyMessage.textContent =
                "No surprises yet. Create a little happiness for your partner! 🎁";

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
                "🎁 Reveal time: " + revealDate.toLocaleString();

            if (isMine) {
                author.textContent = isRevealed
                    ? "Your surprise ❤️"
                    : "Your secret surprise — hidden from your partner until reveal time 🔒";
            } else {
                author.textContent = "A surprise from your partner ❤️";
            }

            card.appendChild(title);
            card.appendChild(author);
            card.appendChild(date);

            const message = document.createElement("p");
            message.className = "surprise-content";
            message.textContent = surprise.content;

            if (!isMine || isRevealed) {
                const revealedLabel = document.createElement("p");
                revealedLabel.className = "surprise-revealed-label";
                revealedLabel.textContent = isMine
                    ? "Your surprise is ready! ❤️"
                    : "Your partner has a surprise for you! 💝";

                card.appendChild(revealedLabel);
                card.appendChild(message);

            } else {
                const hiddenLabel = document.createElement("p");
                hiddenLabel.className = "surprise-hidden-label";
                hiddenLabel.textContent =
                    "Only you can see this message before the reveal time. Your partner will see it afterwards. 🤫";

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
// ACCOUNT AND SHARED SPACE
// ==================================================

signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    hideMessage(authMessage);

    const email = document.getElementById("signupEmail").value.trim();
    const password = document.getElementById("signupPassword").value;

    try {
        const { data, error } = await supabase.auth.signUp({
            email,
            password,
            options: {
                emailRedirectTo:
                    window.location.origin + window.location.pathname
            }
        });

        if (error) throw error;

        if (data.session) {
            showMessage(authMessage, "Your account has been created!");
            await showLoggedIn(data.user);
        } else {
            showMessage(
                authMessage,
                "Account created! Please check your email for the confirmation link. Then return here and sign in."
            );
        }

        signupForm.reset();

    } catch (error) {
        showMessage(authMessage, error.message, true);
    }
});

// SIGN IN
loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    hideMessage(authMessage);

    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;

    try {
        const { data, error } =
            await supabase.auth.signInWithPassword({
                email,
                password
            });

        if (error) throw error;

        loginForm.reset();
        await showLoggedIn(data.user);

    } catch (error) {
        showMessage(authMessage, error.message, true);
    }
});

// CREATE SHARED COUPLE SPACE
createCoupleForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    hideMessage(privateMessage);

    const name = document.getElementById("coupleName").value.trim();

    try {
        const { data, error } = await supabase.rpc(
            "create_couple",
            { p_name: name }
        );

        if (error) throw error;

        const result = Array.isArray(data) ? data[0] : data;

        if (!result || !result.invite_code) {
            throw new Error("The invitation code was not returned.");
        }

        showMessage(
            privateMessage,
            "Your shared space has been created! Give your partner this invitation code: " +
            result.invite_code
        );

        await loadCouple();

    } catch (error) {
        showMessage(
            privateMessage,
            "Could not create your space: " + error.message,
            true
        );
    }
});

// JOIN EXISTING COUPLE SPACE
joinCoupleForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    hideMessage(privateMessage);

    const code = document.getElementById("inviteCode").value.trim().toUpperCase();

    try {
        const { error } = await supabase.rpc(
            "join_couple",
            { p_invite_code: code }
        );

        if (error) throw error;

        joinCoupleForm.reset();

        showMessage(
            privateMessage,
            "You have successfully joined your partner's space! ❤️"
        );

        await loadCouple();

    } catch (error) {
        showMessage(
            privateMessage,
            "Could not join the space: " + error.message,
            true
        );
    }
});

// COPY INVITATION CODE
document.getElementById("copyInviteButton").addEventListener(
    "click",
    async () => {
        if (!currentCouple) return;

        try {
            await navigator.clipboard.writeText(currentCouple.invite_code);

            showMessage(
                privateMessage,
                "Invitation code copied successfully! ❤️"
            );

        } catch (error) {
            showMessage(
                privateMessage,
                "Please copy the invitation code manually: " +
                currentCouple.invite_code,
                true
            );
        }
    }
);

// SIGN OUT
logoutButton.addEventListener("click", async () => {
    const { error } = await supabase.auth.signOut();

    if (error) {
        showMessage(privateMessage, error.message, true);
        return;
    }

    showLoggedOut();
});

// RESTORE LOGIN SESSION WHEN THE PAGE OPENS
async function initialiseApp() {
    const { data, error } = await supabase.auth.getSession();

    if (error) {
        showLoggedOut();
        showMessage(authMessage, error.message, true);
        return;
    }

    if (data.session) {
        await showLoggedIn(data.session.user);
    } else {
        showLoggedOut();
    }
}

supabase.auth.onAuthStateChange((event, session) => {
    if (event === "SIGNED_OUT") {
        showLoggedOut();
    }
});

initialiseApp();

console.log("Welcome to FayLuiz! ❤️");

// REGISTER THE SERVICE WORKER
if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
        navigator.serviceWorker.register("./sw.js")
            .catch((error) => {
                console.error(
                    "Service worker registration failed:",
                    error
                );
            });
    });
}
