import { useEffect, useState } from "react";

import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
  setDoc,
} from "firebase/firestore";

import {
  getDownloadURL,
  ref,
  uploadBytes,
} from "firebase/storage";

import {
  db,
  storage,
} from "../../firebase/firebase";

const emptyRoom = {
  name: "",
  type: "Standard",
  pricePerNight: 550,
  maxGuests: 2,
  status: "available",
  description: "",
  image: "",
};

const MAX_IMAGE_SIZE =
  5 * 1024 * 1024;

const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
];

function AdminRooms() {
  const [rooms, setRooms] =
    useState([]);

  const [formData, setFormData] =
    useState(emptyRoom);

  const [
    editingRoomId,
    setEditingRoomId,
  ] = useState(null);

  const [
    selectedImage,
    setSelectedImage,
  ] = useState(null);

  const [
    imagePreview,
    setImagePreview,
  ] = useState("");

  const [
    loading,
    setLoading,
  ] = useState(true);

  const [
    saving,
    setSaving,
  ] = useState(false);

  const [
    uploadingImage,
    setUploadingImage,
  ] = useState(false);

  const [error, setError] =
    useState("");

  const [
    success,
    setSuccess,
  ] = useState("");

  async function loadRooms() {
    try {
      setLoading(true);
      setError("");

      const roomsRef =
        collection(
          db,
          "rooms",
        );

      const roomsQuery =
        query(
          roomsRef,
          orderBy(
            "name",
            "asc",
          ),
        );

      const snapshot =
        await getDocs(
          roomsQuery,
        );

      const data =
        snapshot.docs.map(
          (item) => ({
            id: item.id,
            ...item.data(),
          }),
        );

      setRooms(data);
    } catch (err) {
      console.error(
        "Error loading rooms:",
        err,
      );

      setError(
        "Unable to load rooms.",
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadRooms();
  }, []);

  function handleChange(event) {
    const {
      name,
      value,
    } = event.target;

    setFormData(
      (previous) => ({
        ...previous,
        [name]: value,
      }),
    );
  }

  function handleImageChange(
    event,
  ) {
    const file =
      event.target.files?.[0];

    if (!file) {
      return;
    }

    setError("");
    setSuccess("");

    if (
      !ALLOWED_IMAGE_TYPES.includes(
        file.type,
      )
    ) {
      event.target.value = "";

      setSelectedImage(
        null,
      );

      setImagePreview(
        formData.image || "",
      );

      setError(
        "Please choose a JPG, PNG, WEBP or GIF image.",
      );

      return;
    }

    if (
      file.size >
      MAX_IMAGE_SIZE
    ) {
      event.target.value = "";

      setSelectedImage(
        null,
      );

      setImagePreview(
        formData.image || "",
      );

      setError(
        "Image size must not exceed 5 MB.",
      );

      return;
    }

    setSelectedImage(
      file,
    );

    const previewUrl =
      URL.createObjectURL(
        file,
      );

    setImagePreview(
      previewUrl,
    );
  }

  function resetForm() {
    setFormData(
      emptyRoom,
    );

    setEditingRoomId(
      null,
    );

    setSelectedImage(
      null,
    );

    setImagePreview("");

    setError("");
    setSuccess("");
  }

  function handleEdit(room) {
    setEditingRoomId(
      room.id,
    );

    setFormData({
      name:
        room.name || "",

      type:
        room.type ||
        "Standard",

      pricePerNight:
        room.pricePerNight ??
        550,

      maxGuests:
        room.maxGuests ??
        2,

      status:
        room.status ||
        "available",

      description:
        room.description ||
        "",

      image:
        room.image || "",
    });

    setSelectedImage(
      null,
    );

    setImagePreview(
      room.image || "",
    );

    setError("");
    setSuccess("");

    window.scrollTo({
      top: 0,
      behavior:
        "smooth",
    });
  }

  async function uploadRoomImage(
    roomId,
  ) {
    if (!selectedImage) {
      return formData.image || "";
    }

    try {
      setUploadingImage(
        true,
      );

      const safeFileName =
        selectedImage.name
          .replace(
            /[^a-zA-Z0-9.-]/g,
            "-",
          );

      const imagePath =
        `rooms/${roomId}/${Date.now()}-${safeFileName}`;

      const imageRef =
        ref(
          storage,
          imagePath,
        );

      await uploadBytes(
        imageRef,
        selectedImage,
        {
          contentType:
            selectedImage.type,
        },
      );

      const downloadUrl =
        await getDownloadURL(
          imageRef,
        );

      return downloadUrl;
    } finally {
      setUploadingImage(
        false,
      );
    }
  }

  async function handleSubmit(
    event,
  ) {
    event.preventDefault();

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const trimmedName =
        formData.name.trim();

      if (!trimmedName) {
        throw new Error(
          "Room name is required.",
        );
      }

      const roomId =
        editingRoomId ||
        trimmedName
          .toLowerCase()
          .replace(
            /[^a-z0-9]+/g,
            "-",
          )
          .replace(
            /(^-|-$)/g,
            "",
          );

      const imageUrl =
        await uploadRoomImage(
          roomId,
        );

      const roomRef =
        doc(
          db,
          "rooms",
          roomId,
        );

      await setDoc(
        roomRef,
        {
          name:
            trimmedName,

          type:
            formData.type.trim() ||
            "Standard",

          pricePerNight:
            Number(
              formData.pricePerNight,
            ),

          maxGuests:
            Number(
              formData.maxGuests,
            ),

          status:
            formData.status,

          description:
            formData.description.trim(),

          image:
            imageUrl,
        },
      );

      setSuccess(
        editingRoomId
          ? "Room updated successfully."
          : "Room added successfully.",
      );

      setFormData(
        emptyRoom,
      );

      setEditingRoomId(
        null,
      );

      setSelectedImage(
        null,
      );

      setImagePreview("");

      await loadRooms();
    } catch (err) {
      console.error(
        "Error saving room:",
        err,
      );

      if (
        err.code ===
        "permission-denied"
      ) {
        setError(
          "You don't have permission to manage rooms. Check your Firebase Storage Rules and Firestore Rules.",
        );
      } else {
        setError(
          err.message ||
            "Unable to save the room.",
        );
      }
    } finally {
      setSaving(false);
      setUploadingImage(
        false,
      );
    }
  }

  async function handleDelete(
    roomId,
  ) {
    const confirmed =
      window.confirm(
        "Are you sure you want to delete this room?",
      );

    if (!confirmed) {
      return;
    }

    try {
      setError("");
      setSuccess("");

      await deleteDoc(
        doc(
          db,
          "rooms",
          roomId,
        ),
      );

      setSuccess(
        "Room deleted successfully.",
      );

      if (
        editingRoomId ===
        roomId
      ) {
        resetForm();
      }

      await loadRooms();
    } catch (err) {
      console.error(
        "Error deleting room:",
        err,
      );

      if (
        err.code ===
        "permission-denied"
      ) {
        setError(
          "You don't have permission to delete rooms. Check your Firestore Rules.",
        );
      } else {
        setError(
          "Unable to delete the room.",
        );
      }
    }
  }

  const isBusy =
    saving ||
    uploadingImage;

  return (
    <div>
      <div>
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#f95959]">
          Property Management
        </p>

        <h2 className="mt-2 text-3xl font-bold text-[#142d4c]">
          Rooms
        </h2>

        <p className="mt-2 text-slate-600">
          Add, edit and manage
          the rooms at The
          Palace New.
        </p>
      </div>

      {error && (
        <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm leading-6 text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="mt-6 rounded-xl border border-green-200 bg-green-50 p-4 text-sm leading-6 text-green-700">
          {success}
        </div>
      )}

      <div className="mt-8 grid gap-8 xl:grid-cols-[430px_1fr]">
        {/* FORM */}

        <div className="h-fit rounded-2xl bg-white p-6 shadow-sm md:p-7">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="text-xl font-bold text-[#142d4c]">
                {editingRoomId
                  ? "Edit Room"
                  : "Add Room"}
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                {editingRoomId
                  ? "Update the room information below."
                  : "Create a new room."}
              </p>
            </div>

            {editingRoomId && (
              <button
                type="button"
                onClick={
                  resetForm
                }
                className="text-sm font-semibold text-[#f95959] hover:text-[#142d4c]"
              >
                Cancel
              </button>
            )}
          </div>

          <form
            onSubmit={
              handleSubmit
            }
            className="mt-7 space-y-5"
          >
            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Room name
              </label>

              <input
                type="text"
                name="name"
                value={
                  formData.name
                }
                onChange={
                  handleChange
                }
                placeholder="Standard Room 1"
                required
                className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-[#142d4c]"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Room type
              </label>

              <input
                type="text"
                name="type"
                value={
                  formData.type
                }
                onChange={
                  handleChange
                }
                placeholder="Standard"
                required
                className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-[#142d4c]"
              />
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Price per night
                </label>

                <input
                  type="number"
                  name="pricePerNight"
                  value={
                    formData.pricePerNight
                  }
                  onChange={
                    handleChange
                  }
                  min="0"
                  required
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-[#142d4c]"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Maximum guests
                </label>

                <input
                  type="number"
                  name="maxGuests"
                  value={
                    formData.maxGuests
                  }
                  onChange={
                    handleChange
                  }
                  min="1"
                  required
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-[#142d4c]"
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Status
              </label>

              <select
                name="status"
                value={
                  formData.status
                }
                onChange={
                  handleChange
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 outline-none transition focus:border-[#142d4c]"
              >
                <option value="available">
                  Available
                </option>

                <option value="maintenance">
                  Maintenance
                </option>

                <option value="inactive">
                  Inactive
                </option>
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Description
              </label>

              <textarea
                name="description"
                value={
                  formData.description
                }
                onChange={
                  handleChange
                }
                rows="5"
                placeholder="Describe the room..."
                className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-[#142d4c]"
              />
            </div>

            {/* IMAGE UPLOAD */}

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Room image
              </label>

              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={
                  handleImageChange
                }
                className="block w-full cursor-pointer rounded-xl border border-slate-300 bg-white text-sm text-slate-600 file:mr-4 file:border-0 file:bg-[#142d4c] file:px-4 file:py-3 file:font-semibold file:text-white hover:file:bg-[#f95959]"
              />

              <p className="mt-2 text-xs leading-5 text-slate-500">
                JPG, PNG, WEBP or GIF.
                Maximum size: 5 MB.
              </p>

              {imagePreview && (
                <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
                  <img
                    src={
                      imagePreview
                    }
                    alt="Room preview"
                    className="h-56 w-full object-cover"
                  />
                </div>
              )}

              {selectedImage && (
                <p className="mt-2 break-all text-xs text-slate-500">
                  Selected:{" "}
                  {selectedImage.name}
                </p>
              )}

              {editingRoomId &&
                !selectedImage &&
                formData.image && (
                  <p className="mt-2 text-xs text-green-600">
                    Current room image
                    will remain unless
                    you select a new
                    image.
                  </p>
                )}
            </div>

            <button
              type="submit"
              disabled={
                isBusy
              }
              className="w-full rounded-full bg-[#142d4c] px-6 py-4 font-semibold text-white transition hover:bg-[#f95959] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {uploadingImage
                ? "Uploading image..."
                : saving
                  ? "Saving..."
                  : editingRoomId
                    ? "Update Room"
                    : "Add Room"}
            </button>
          </form>
        </div>

        {/* ROOMS TABLE */}

        <div className="rounded-2xl bg-white p-6 shadow-sm md:p-7">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h3 className="text-xl font-bold text-[#142d4c]">
                Existing Rooms
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                {rooms.length}{" "}
                room
                {rooms.length ===
                1
                  ? ""
                  : "s"}
              </p>
            </div>
          </div>

          {loading ? (
            <div className="py-16 text-center text-slate-500">
              Loading rooms...
            </div>
          ) : rooms.length ===
            0 ? (
            <div className="py-16 text-center">
              <p className="text-slate-500">
                No rooms
                found.
              </p>

              <p className="mt-2 text-sm text-slate-400">
                Use the form
                on the left
                to add your
                first room.
              </p>
            </div>
          ) : (
            <div className="mt-6 overflow-x-auto">
              <table className="w-full min-w-[760px] text-left">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                    <th className="px-4 py-4">
                      Room
                    </th>

                    <th className="px-4 py-4">
                      Price
                    </th>

                    <th className="px-4 py-4">
                      Guests
                    </th>

                    <th className="px-4 py-4">
                      Status
                    </th>

                    <th className="px-4 py-4">
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {rooms.map(
                    (room) => (
                      <tr
                        key={
                          room.id
                        }
                        className="border-b border-slate-100 last:border-0"
                      >
                        <td className="px-4 py-5">
                          <div className="flex items-center gap-3">
                            {room.image ? (
                              <img
                                src={
                                  room.image
                                }
                                alt={
                                  room.name
                                }
                                className="h-14 w-14 rounded-xl object-cover"
                              />
                            ) : (
                              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-[10px] font-medium text-slate-400">
                                No image
                              </div>
                            )}

                            <div>
                              <p className="font-semibold text-[#142d4c]">
                                {
                                  room.name
                                }
                              </p>

                              <p className="mt-1 text-sm text-slate-500">
                                {
                                  room.type
                                }
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-5 text-sm text-slate-700">
                          GHS{" "}
                          {Number(
                            room.pricePerNight ||
                              0,
                          ).toLocaleString()}
                        </td>

                        <td className="px-4 py-5 text-sm text-slate-700">
                          {
                            room.maxGuests
                          }
                        </td>

                        <td className="px-4 py-5">
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                              room.status ===
                              "available"
                                ? "bg-green-100 text-green-700"
                                : room.status ===
                                    "maintenance"
                                  ? "bg-yellow-100 text-yellow-700"
                                  : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {
                              room.status
                            }
                          </span>
                        </td>

                        <td className="px-4 py-5">
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                handleEdit(
                                  room,
                                )
                              }
                              className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-[#142d4c] transition hover:bg-slate-50"
                            >
                              Edit
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                handleDelete(
                                  room.id,
                                )
                              }
                              className="rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-50"
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ),
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default AdminRooms;