const PLACEHOLDER_IMAGE =
    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='240' height='240' viewBox='0 0 240 240'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' x2='1' y1='0' y2='1'%3E%3Cstop stop-color='%233767c8'/%3E%3Cstop offset='1' stop-color='%2314b8a6'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='240' height='240' fill='%23eef7ff'/%3E%3Ccircle cx='120' cy='92' r='42' fill='url(%23g)'/%3E%3Cpath d='M48 210c9-48 41-76 72-76s63 28 72 76' fill='url(%23g)'/%3E%3C/svg%3E";

const form = document.querySelector("#profile-form");
const profileIdInput = document.querySelector("#profile-id");
const nameInput = document.querySelector("#name");
const bioInput = document.querySelector("#bio");
const imageInput = document.querySelector("#image_url");
const submitButton = document.querySelector("#submit-button");
const cancelEditButton = document.querySelector("#cancel-edit");
const profilesList = document.querySelector("#profiles-list");
const statusMessage = document.querySelector("#status-message");
const profileCount = document.querySelector("#profile-count");
const previewImage = document.querySelector("#preview-image");
const previewName = document.querySelector("#preview-name");
const previewBio = document.querySelector("#preview-bio");

let profiles = [];

function setStatus(message = "", isError = false) {
    statusMessage.textContent = message;
    statusMessage.style.color = isError ? "#c62850" : "#3767c8";
}

function getFormValues() {
    return {
        name: nameInput.value.trim(),
        bio: bioInput.value.trim(),
        image_url: imageInput.value.trim(),
    };
}

function clearErrors() {
    document.querySelectorAll(".error-message").forEach((element) => {
        element.textContent = "";
    });
}

function showErrors(errors) {
    clearErrors();
    Object.entries(errors).forEach(([field, message]) => {
        const target = document.querySelector(`[data-error-for="${field}"]`);
        if (target) {
            target.textContent = message;
        }
    });
}

function validateClient(profile) {
    const errors = {};
    if (!profile.name) {
        errors.name = "Name is required.";
    } else if (profile.name.length > 80) {
        errors.name = "Name must be 80 characters or fewer.";
    }

    if (!profile.bio) {
        errors.bio = "Bio is required.";
    } else if (profile.bio.length > 280) {
        errors.bio = "Bio must be 280 characters or fewer.";
    }

    if (profile.image_url) {
        try {
            const url = new URL(profile.image_url);
            if (!["http:", "https:"].includes(url.protocol)) {
                errors.image_url = "Use a valid http or https image URL.";
            }
        } catch {
            errors.image_url = "Use a valid http or https image URL.";
        }
    }

    return errors;
}

function imageSource(url) {
    return url || PLACEHOLDER_IMAGE;
}

function attachImageFallback(img) {
    img.addEventListener("error", () => {
        if (img.src !== PLACEHOLDER_IMAGE) {
            img.src = PLACEHOLDER_IMAGE;
        }
    });
}

function updatePreview(profile) {
    previewName.textContent = profile?.name || "Your Name";
    previewBio.textContent =
        profile?.bio || "Your generated profile card will appear here after submission.";
    previewImage.src = imageSource(profile?.image_url || "");
}

function resetForm() {
    form.reset();
    profileIdInput.value = "";
    submitButton.textContent = "Submit Profile";
    cancelEditButton.hidden = true;
    clearErrors();
}

function profileCardTemplate(profile) {
    const card = document.createElement("article");
    card.className = "profile-card saved-card";
    card.dataset.profileId = profile.id;

    const image = document.createElement("img");
    image.src = imageSource(profile.image_url);
    image.alt = `${profile.name} profile image`;
    attachImageFallback(image);

    const content = document.createElement("div");
    content.className = "profile-content";

    const heading = document.createElement("h2");
    heading.textContent = profile.name;

    const bio = document.createElement("p");
    bio.textContent = profile.bio;

    const actions = document.createElement("div");
    actions.className = "card-actions";

    const editButton = document.createElement("button");
    editButton.className = "icon-button";
    editButton.type = "button";
    editButton.textContent = "Edit";
    editButton.addEventListener("click", () => startEdit(profile));

    const deleteButton = document.createElement("button");
    deleteButton.className = "icon-button danger";
    deleteButton.type = "button";
    deleteButton.textContent = "Delete";
    deleteButton.addEventListener("click", () => deleteProfile(profile.id));

    content.append(heading, bio);
    actions.append(editButton, deleteButton);
    card.append(image, content, actions);
    return card;
}

function renderProfiles() {
    profilesList.innerHTML = "";
    profileCount.textContent = `${profiles.length} ${profiles.length === 1 ? "profile" : "profiles"}`;

    if (profiles.length === 0) {
        const empty = document.createElement("p");
        empty.className = "empty-state";
        empty.textContent = "No profiles yet. Submit the form to create the first one.";
        profilesList.append(empty);
        updatePreview(null);
        return;
    }

    profiles.forEach((profile) => {
        profilesList.append(profileCardTemplate(profile));
    });
    updatePreview(profiles[0]);
}

async function apiRequest(url, options = {}) {
    const response = await fetch(url, {
        headers: {
            "Content-Type": "application/json",
            ...(options.headers || {}),
        },
        ...options,
    });

    const data = await response.json();
    if (!response.ok) {
        const error = new Error(data.error || "Request failed.");
        error.payload = data;
        throw error;
    }

    return data;
}

async function loadProfiles() {
    try {
        profiles = await apiRequest("/profiles");
        renderProfiles();
        setStatus("");
    } catch {
        setStatus("Could not load profiles. Please try again.", true);
    }
}

async function saveProfile(event) {
    event.preventDefault();
    const profile = getFormValues();
    const errors = validateClient(profile);

    if (Object.keys(errors).length > 0) {
        showErrors(errors);
        return;
    }

    clearErrors();
    submitButton.disabled = true;
    const editingId = profileIdInput.value;

    try {
        const saved = await apiRequest(editingId ? `/profiles/${editingId}` : "/profiles", {
            method: editingId ? "PUT" : "POST",
            body: JSON.stringify(profile),
        });

        if (editingId) {
            profiles = profiles.map((item) => (item.id === saved.id ? saved : item));
            setStatus("Profile updated successfully.");
        } else {
            profiles = [saved, ...profiles];
            setStatus("Profile created successfully.");
        }

        renderProfiles();
        updatePreview(saved);
        resetForm();
    } catch (error) {
        if (error.payload?.errors) {
            showErrors(error.payload.errors);
        }
        setStatus(error.message || "Something went wrong. Please try again.", true);
    } finally {
        submitButton.disabled = false;
    }
}

function startEdit(profile) {
    profileIdInput.value = profile.id;
    nameInput.value = profile.name;
    bioInput.value = profile.bio;
    imageInput.value = profile.image_url;
    submitButton.textContent = "Update Profile";
    cancelEditButton.hidden = false;
    updatePreview(profile);
    clearErrors();
    setStatus(`Editing ${profile.name}.`);
    nameInput.focus();
}

async function deleteProfile(id) {
    try {
        await apiRequest(`/profiles/${id}`, { method: "DELETE" });
        profiles = profiles.filter((profile) => profile.id !== id);
        renderProfiles();
        resetForm();
        setStatus("Profile deleted successfully.");
    } catch (error) {
        setStatus(error.message || "Could not delete profile.", true);
    }
}

form.addEventListener("submit", saveProfile);
cancelEditButton.addEventListener("click", () => {
    resetForm();
    setStatus("Edit cancelled.");
});
attachImageFallback(previewImage);
updatePreview(null);
loadProfiles();
