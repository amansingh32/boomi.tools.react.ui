import React, { useState, useEffect, useMemo } from "react";
import { SERVER_URL } from "../utils/constants";
import { Card, Table, Col, Button, Spinner, Form } from "react-bootstrap";
import DataTable from "../components/DataTable";
import { BiCross, BiFolder, BiSave, BiRefresh } from "react-icons/bi";
import { FaUpload } from "react-icons/fa";
import axios from "axios";
import { FiDelete } from "react-icons/fi";
import { toast, ToastContainer } from "react-toastify";
import { MdDeleteForever, MdDeleteSweep, MdRestore } from "react-icons/md";
import { RiDeleteBack2Line } from "react-icons/ri";
import { useCallback } from "react";


function FileUploader() {
    const [selectedFile, setSelectedFile] = useState(null);
    const [folderName, setFolderName] = useState("");
    const [showFolderInput, setShowFolderInput] = useState(false);
    const [folders, setFolders] = useState([]);
    const [selectedFolder, setSelectedFolder] = useState("");
    const [files, setFiles] = useState({}); // ✅ store files per folder
    const [uploadingFolder, setUploadingFolder] = useState("");
    const [loading, setLoading] = useState({});
    const [searchQueries, setSearchQueries] = useState({}); // ✅ store search query per folder
    const [showTrashFolder, setShowTrashFolder] = useState(false);
    const [trashFiles, setTrashFiles] = useState([]);

    // ✅ Fetch available folders
    const fetchFolders = async () => {
        try {
            const response = await fetch(`${SERVER_URL}/api/list-folders`);
            const data = await response.json();
            setFolders(data);
        } catch (error) {
            console.error("Error fetching folders:", error);
        }
    };

    const fetchTrashFolderFiles = async () => {
        try {
            const response = await axios.get(`${SERVER_URL}/api/getDeletedFiles`);
            // const data=await response.json();
            if (response.data) {
                setTrashFiles(Object.values(response.data));
            }
            console.log(response);
        }
        catch (err) {
            console.log(err);
        }
    }


    const fetchFiles = async (folder) => {
        setLoading((prev) => ({ ...prev, [folder]: true }));

        try {
            const response = await fetch(`${SERVER_URL}/api/files/${folder}`);
            const data = await response.json();
            setFiles((prev) => ({
                ...prev,
                [folder]: data,
            }));
            setLoading((prev) => ({ ...prev, [folder]: false }));
        } catch (error) {
            console.error("Error fetching files:", error);
            setLoading((prev) => ({ ...prev, [folder]: false }));
        }
    };

    // ✅ Fetch folders on mount
    useEffect(() => {
        fetchFolders();
    }, []);

    // ✅ Fetch files whenever folders change
    useEffect(() => {
        folders.forEach((folder) => fetchFiles(folder));
    }, [folders]);

    const handleFileChange = (event, folder) => {
        const file = event.target.files[0];
        if (!file) return;

        setSelectedFile(file);
        setUploadingFolder(folder);
        setSelectedFolder(folder);

        handleUpload(file, folder);
    };

    const handleCreateFolder = async () => {
        if (!folderName) {
            alert("Enter folder name");
            return;
        }
        try {
            const response = await fetch(
                `${SERVER_URL}/api/create-folder?folder_name=${folderName}`,
                { method: "POST" }
            );
            const text = await response.text();

            setShowFolderInput(false);
            setFolderName("");
            fetchFolders();
        } catch (error) {
            console.error("Error creating folder:", error);
        }
    };

    const handleUpload = async (file, folder) => {
        if (!file) {
            alert("Please select a file first!");
            return;
        }
        if (!folder) {
            alert("Please select a folder!");
            return;
        }

        const formData = new FormData();
        formData.append("file", file);
        formData.append("folder_name", folder);
        console.log({ file, folder });

        try {
            const response = await fetch(`${SERVER_URL}/api/upload`, {
                method: "POST",
                body: formData,
            });
            if (response.ok) {
                // toast.success("File uploaded successfully!");
                fetchFiles(folder);
                setSelectedFile(null);
                setUploadingFolder(null);
            } else {
                toast.error("File upload failed.");
            }
        } catch (error) {
            console.error("Error uploading file:", error);
        }
    };

    const handleFileDelete = async (fileName, folder) => {
        console.log(fileName, folder);
        if (!fileName || !folder) {
            return;
        }
        try {
            const response = await axios.post(
                `${SERVER_URL}/api/deleteFile`,
                null,
                {
                    params: {
                        fileName,
                        folder_name: folder,
                    },
                }
            );
            console.log(response);
            if (response.status == 200) {
                // toast.success("File deleted successfully!");
                fetchFiles(folder);
                fetchTrashFolderFiles();

                setUploadingFolder(null);
            } else {
                toast.error("File upload failed.");
            }
        } catch (error) {
            console.error("Error deleting file:", error);
        }
    };

    const handleRestoreFile = useCallback(async (fileName, folder) => {
        console.log(fileName, folder);
        if (!fileName || !folder) {
            return;
        }
        try {
            const response = await axios.post(
                `${SERVER_URL}/api/restoreFile`,
                null,
                {
                    params: {
                        fileName,
                        folder_name: folder,
                    },
                }
            );
            console.log(response);
            if (response.status === 200) {

                await Promise.all([
                    fetchFiles(folder),
                    fetchTrashFolderFiles(),
                    fetchFolders(),
                ]);
                setUploadingFolder(null);
            } else {
                toast.error("File restore failed.");
            }
        } catch (error) {
            console.error("Error uploading file:", error);
        }
    })

    const formatFileSize = (bytes) => {
        if (bytes === 0) return "0 Bytes";
        const k = 1024;
        const sizes = ["Bytes", "KB", "MB", "GB"];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return (
            parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i]
        );
    };

    const handleDeleteFolder = useCallback(async (folder) => {

        if (!folder) {
            return;
        }
        try {
            const response = await axios.post(
                `${SERVER_URL}/api/delete-folder`,
                null,
                {
                    params: {
                        folder_name: folder,
                    },
                }
            );
            console.log(response);
            if (response.status === 200) {
                await Promise.all([fetchFolders(),
                fetchTrashFolderFiles()
                ]);
                setUploadingFolder(null);
            } else {
                toast.error("File restore failed.");
            }
        } catch (error) {
            console.error("Error uploading file:", error);
        }
    })

    const tableColumns = useMemo(
        () => [
            {
                header: <span style={{ fontSize: "11px" }}>Name</span>,
                accessor: "FileName",
                render: (item) => (
                    <span
                        style={{
                            fontSize: "11px",
                            cursor: "pointer",
                        }}
                        onClick={async () => {
                            console.log(item?.FileName, item?.folder);
                            if (item?.FileName && item?.folder) {
                                const extension = item.FileName.split(".")
                                    .pop()
                                    .toLowerCase();
                                const fileUrl = `${SERVER_URL}/files/${encodeURIComponent(
                                    item.folder
                                )}/${encodeURIComponent(item.FileName)}`;

                                if (extension === "pdf") {
                                    window.open(fileUrl, "_blank");
                                } else {
                                    const link = document.createElement("a");
                                    link.href = fileUrl;
                                    link.setAttribute("download", item.FileName);
                                    document.body.appendChild(link);
                                    link.click();
                                    link.remove();
                                }
                            }
                        }}
                    >
                        {item.FileName}
                    </span>
                ),
            },
            {
                header: <span style={{ fontSize: "11px" }}>Size</span>,
                accessor: "fileSize",
                render: (item) => (
                    <span style={{ fontSize: "11px" }}>
                        {formatFileSize(item.fileSize)}
                    </span>
                ),
            },
            {
                header: <span style={{ fontSize: "11px" }}>Type</span>,
                accessor: "fileType",
                render: (item) => (
                    <span style={{ fontSize: "11px" }}>


                        {item.FileName.split(".").pop().toLowerCase()}

                    </span>
                ),
            },
            {
                header: <span style={{ fontSize: "11px" }}>Actions</span>,
                accessor: "fileType",
                render: (item) => (
                    <button
                        style={{
                            textDecoration: "none",
                            border: "none",
                            background: "transparent",
                            paddingTop: 0,
                        }}
                        onClick={() => {

                            handleFileDelete(item?.FileName, item?.folder);


                        }}
                    >
                        <MdDeleteForever />
                    </button>
                ),
            },
        ],
        [showTrashFolder]
    );

    const trashtableColumns = useMemo(
        () => [
            {
                header: <span style={{ fontSize: "11px" }}>Name</span>,
                accessor: "FileName",
                render: (item) => (
                    <span
                        style={{
                            fontSize: "11px",
                            cursor: "pointer",
                            color: "red"
                        }}

                    >
                        {item?.fileName}
                    </span>
                ),
            },
            {
                header: <span style={{ fontSize: "11px" }}>Size</span>,
                accessor: "fileSize",
                render: (item) => (
                    <span style={{ fontSize: "11px" }}>
                        {formatFileSize(item.fileSize || item.size)}
                    </span>
                ),
            },
            {
                header: <span style={{ fontSize: "11px" }}>Type</span>,
                accessor: "fileType",
                render: (item) => (
                    <span style={{ fontSize: "11px" }}>


                        {item?.fileName?.split(".")?.pop()?.toLowerCase()}

                    </span>
                ),
            },
            {
                header: <span style={{ fontSize: "11px" }}>Actions</span>,
                accessor: "fileType",
                render: (item) => (
                    <button
                        style={{
                            textDecoration: "none",
                            border: "none",
                            background: "transparent",
                            paddingTop: 0,
                        }}
                        onClick={() => {

                            handleRestoreFile(item?.fileName, item?.folder);

                        }}
                    >
                        <MdRestore />
                    </button>
                ),
            },
        ],
        []
    );

    useEffect(() => {
        fetchTrashFolderFiles();
    }, [])

    // useEffect(() => {
    //     fetchTrashFolderFiles();

    //     fetchFiles();

    // }, [showTrashFolder, handleDeleteFolder, handleRestoreFile])


    return (
        <div
            style={{
                minHeight: "100vh",
                backgroundColor: "#f9fafb",
                padding: "12px",
            }}
        >
            <div style={{ margin: "0 auto" }}>
                {/* Header */}
                <div
                    style={{
                        backgroundColor: "white",
                        borderRadius: "8px",
                        boxShadow: "0 1px 3px rgba(0, 0, 0, 0.1)",
                        border: "1px solid #e5e7eb",
                        padding: "8px",
                        marginBottom: "10px",
                    }}
                >
                    <div
                        style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            flexWrap: "wrap",
                            gap: "8px",
                        }}
                    >
                        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                            <h1
                                style={{
                                    fontSize: "14px",
                                    fontWeight: "bold",
                                    color: "#111827",
                                    margin: "0",
                                }}
                            >
                                Document Management
                            </h1>
                        </div>

                        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                            <Form.Check
                                type="switch"
                                id="custom-switch"
                                checked={showTrashFolder}
                                onChange={(e) => setShowTrashFolder(e.target.checked)}
                            />

                            {!showFolderInput ? (
                                <button
                                    onClick={() => setShowFolderInput(true)}
                                    className="btn btn-primary btn-sm"
                                >
                                    <BiFolder />
                                </button>
                            ) : (
                                <div
                                    style={{ display: "flex", alignItems: "center", gap: "8px" }}
                                >
                                    <input
                                        type="text"
                                        placeholder="Enter folder name"
                                        value={folderName}
                                        onChange={(e) => setFolderName(e.target.value)}
                                        style={{
                                            padding: "10px 12px",
                                            border: "1px solid #d1d5db",
                                            borderRadius: "8px",
                                            outline: "none",
                                            fontSize: "14px",
                                            minWidth: "200px",
                                            height: "23px",
                                        }}
                                        onKeyPress={(e) =>
                                            e.key === "Enter" && handleCreateFolder()
                                        }
                                        onFocus={(e) => (e.target.style.borderColor = "#2563eb")}
                                        onBlur={(e) => (e.target.style.borderColor = "#d1d5db")}
                                    />
                                    <button
                                        onClick={handleCreateFolder}
                                        className="btn btn-sm btn-success"
                                    >
                                        <BiSave />
                                    </button>
                                    <button
                                        onClick={() => {
                                            setShowFolderInput(false);
                                            setFolderName("");
                                        }}
                                        className="btn btn-sm"
                                        style={{
                                            backgroundColor: "#6b7280",
                                        }}
                                    >
                                        <BiCross />
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {folders.length === 0 ? (
                    <div style={{ textAlign: "center", padding: "48px 0" }}>
                        <div style={{ fontSize: "64px", marginBottom: "16px" }}>📂</div>
                        <h3
                            style={{
                                fontSize: "18px",
                                fontWeight: "500",
                                color: "#111827",
                                marginBottom: "8px",
                            }}
                        >
                            No folders found
                        </h3>
                        <p style={{ color: "#6b7280" }}>
                            Create your first folder to get started
                        </p>
                    </div>
                ) : (
                    <div
                        style={{ display: "flex", flexDirection: "row", flexWrap: "wrap" }}
                    >
                        {folders.map((folder) => {
                            const query = searchQueries[folder] || "";
                            const filteredFiles =
                                files[folder]?.filter((file) =>
                                    file.FileName.toLowerCase().includes(
                                        query.toLowerCase().trim()
                                    )
                                ) || [];

                            return (
                                <Col key={folder} className="p-1 mt-0" md={4}>
                                    <Card className="h-100 shadow-sm">
                                        <Card.Header className="d-flex flex-row py-2 bg-light">
                                            <div className="d-flex flex-row justify-content-between align-items-center gap-3">
                                                {/* Left side - Folder name */}
                                                <div style={{ fontSize: "12px", fontWeight: "bold" }}>
                                                    {folder}
                                                </div>

                                                {/* Right side - Controls */}
                                                <div
                                                    style={{
                                                        display: "flex",
                                                        alignItems: "center",
                                                        gap: "6px",
                                                        flexWrap: "nowrap",
                                                    }}
                                                >
                                                    <input
                                                        type="file"
                                                        id={`file-${folder}`}
                                                        onChange={(e) => handleFileChange(e, folder)}
                                                        style={{ display: "none" }}
                                                    />

                                                    {/* Search box */}
                                                    <input
                                                        type="text"
                                                        placeholder="Search files..."
                                                        value={query}
                                                        onChange={(e) =>
                                                            setSearchQueries((prev) => ({
                                                                ...prev,
                                                                [folder]: e.target.value,
                                                            }))
                                                        }
                                                        style={{
                                                            width: "150px",
                                                            padding: "4px 6px",
                                                            fontSize: "12px",
                                                            border: "1px solid #d1d5db",
                                                            borderRadius: "4px",
                                                        }}
                                                    />

                                                    {/* Upload button */}
                                                    <label
                                                        htmlFor={`file-${folder}`}
                                                        style={{
                                                            fontSize: "13px",
                                                            padding: "2px 8px",
                                                            border: "1px solid #6c757d",
                                                            borderRadius: "4px",
                                                            cursor: "pointer",
                                                            display: "inline-block",
                                                        }}
                                                    >
                                                        <FaUpload />
                                                    </label>

                                                    {/* Refresh button */}
                                                    <Button
                                                        variant="outline-secondary"
                                                        size="sm"
                                                        onClick={() => fetchFiles(folder)}
                                                        disabled={loading[folder]}
                                                        title="Refresh"
                                                        style={{ fontSize: "13px", padding: "2px 8px" }}
                                                    >
                                                        {loading[folder] ? (
                                                            <Spinner animation="border" size="sm" />
                                                        ) : (
                                                            <BiRefresh />
                                                        )}
                                                    </Button>
                                                    <Button
                                                        variant="outline-secondary"
                                                        size="sm"
                                                        onClick={() => handleDeleteFolder(folder)}
                                                        disabled={loading[folder]}
                                                        title="Delete folder"
                                                        style={{ fontSize: "13px", padding: "2px 8px" }}
                                                    >
                                                        {loading[folder] ? (
                                                            <Spinner animation="border" size="sm" />
                                                        ) : (
                                                            <MdDeleteForever />
                                                        )}
                                                    </Button>
                                                </div>
                                            </div>



                                        </Card.Header>

                                        <Card.Body className="p-0">
                                            <DataTable
                                                data={filteredFiles.map((file) => ({
                                                    ...file,
                                                    folder,
                                                }))}
                                                identifier={folder}
                                                columns={tableColumns}
                                                maxRows={10}
                                                showRowLimit={true}
                                            />
                                        </Card.Body>
                                    </Card>
                                </Col>
                            );
                        })}
                    </div>
                )}
                {
                    showTrashFolder && <Col className="p-1 mt-0" md={4}>
                        <Card className="h-100 shadow-sm">
                            <Card.Header className="d-flex flex-column py-2 bg-light">
                                <div className="d-flex justify-content-between align-items-center">
                                    <div style={{ fontSize: "12px", fontWeight: "bold" }}>
                                        Trash folder
                                    </div>

                                </div>


                            </Card.Header>



                            <Card.Body className="p-0">
                                <DataTable
                                    data={trashFiles}
                                    columns={trashtableColumns}
                                    maxRows={10}
                                    showRowLimit={true}
                                />
                            </Card.Body>
                        </Card>
                    </Col>

                }
            </div>
            <ToastContainer position="top-right" />
        </div>
    );
}

export default FileUploader;
