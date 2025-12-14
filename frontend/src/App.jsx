import React, { useEffect, useState } from "react";
import axios from "axios";
import {
  Box,
  Button,
  Card,
  CardContent,
  Grid,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

export default function App() {
  const [token, setToken] = useState("");
  const [sweets, setSweets] = useState([]);
  const [newSweet, setNewSweet] = useState({
    name: "",
    category: "",
    price: 0,
    quantity: 0,
  });

  // Register admin
  const registerAdmin = async () => {
    try {
      const res = await axios.post(
        "http://localhost:3000/api/auth/register",
        { email: "admin@test.com", password: "123456", role: "admin" },
        { headers: { "Content-Type": "application/json" } }
      );
      alert("Admin registered with ID: " + res.data.id);
    } catch (err) {
      alert(err.response?.data?.message || "Registration failed");
    }
  };

  // Login
  const login = async () => {
    try {
      const res = await axios.post(
        "http://localhost:3000/api/auth/login",
        { email: "admin@test.com", password: "123456" },
        { headers: { "Content-Type": "application/json" } }
      );
      setToken(res.data.token);
      alert("Admin login successful");
    } catch (err) {
      alert(err.response?.data?.message || "Login failed");
    }
  };

  // Fetch sweets
  const fetchSweets = async () => {
    try {
      const res = await axios.get("http://localhost:3000/api/sweets", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setSweets(res.data);
    } catch {
      alert("Error fetching sweets");
    }
  };

  // Add sweet
  const addSweet = async () => {
    try {
      await axios.post("http://localhost:3000/api/sweets", newSweet, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setNewSweet({ name: "", category: "", price: 0, quantity: 0 });
      fetchSweets();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to add sweet");
    }
  };

  // Purchase sweet
  const purchaseSweet = async (id) => {
    try {
      await axios.post(
        `http://localhost:3000/api/sweets/${id}/purchase`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      fetchSweets();
    } catch {
      alert("Failed to purchase");
    }
  };

  // Restock sweet
  const restockSweet = async (id) => {
    const amount = parseInt(prompt("Enter restock amount:"));
    if (!amount) return;
    try {
      await axios.post(
        `http://localhost:3000/api/sweets/${id}/restock`,
        { amount },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      fetchSweets();
    } catch {
      alert("Failed to restock");
    }
  };

  useEffect(() => {
    if (token) fetchSweets();
  }, [token]);

  return (
    <Box sx={{ p: 4, maxWidth: 900, mx: "auto" }}>
      <Typography variant="h3" mb={4} textAlign="center">
        🍭 Sweet Shop
      </Typography>

      {!token && (
        <Stack direction="row" spacing={2} justifyContent="center" mb={4}>
          <Button variant="contained" color="secondary" onClick={registerAdmin}>
            Register Admin
          </Button>
          <Button variant="contained" color="primary" onClick={login}>
            Login as Admin
          </Button>
        </Stack>
      )}

      {token && (
        <>
          {/* Add Sweet Form */}
          <Card sx={{ mb: 4, p: 2, backgroundColor: "#f9f9f9" }}>
            <Typography variant="h5" mb={2}>
              Add New Sweet
            </Typography>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6} md={3}>
                <TextField
                  label="Name"
                  fullWidth
                  value={newSweet.name}
                  onChange={(e) =>
                    setNewSweet({ ...newSweet, name: e.target.value })
                  }
                />
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <TextField
                  label="Category"
                  fullWidth
                  value={newSweet.category}
                  onChange={(e) =>
                    setNewSweet({ ...newSweet, category: e.target.value })
                  }
                />
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <TextField
                  label="Price"
                  type="number"
                  fullWidth
                  value={newSweet.price}
                  onChange={(e) =>
                    setNewSweet({
                      ...newSweet,
                      price: parseFloat(e.target.value),
                    })
                  }
                />
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <TextField
                  label="Quantity"
                  type="number"
                  fullWidth
                  value={newSweet.quantity}
                  onChange={(e) =>
                    setNewSweet({
                      ...newSweet,
                      quantity: parseInt(e.target.value),
                    })
                  }
                />
              </Grid>
              <Grid item xs={12}>
                <Button variant="contained" color="primary" onClick={addSweet}>
                  Add Sweet
                </Button>
              </Grid>
            </Grid>
          </Card>

          {/* Sweets List */}
          <Typography variant="h5" mb={2}>
            Available Sweets
          </Typography>
          {sweets.length === 0 && <Typography>No sweets available</Typography>}

          <Grid container spacing={2}>
            {sweets.map((s) => (
              <Grid item xs={12} sm={6} md={4} key={s.id}>
                <Card sx={{ p: 2, display: "flex", flexDirection: "column" }}>
                  <CardContent>
                    <Typography variant="h6">{s.name}</Typography>
                    <Typography color="text.secondary">{s.category}</Typography>
                    <Typography>Price: ₹{s.price}</Typography>
                    <Typography>Qty: {s.quantity}</Typography>
                  </CardContent>
                  <Stack direction="row" spacing={1} mt="auto">
                    <Button
                      variant="contained"
                      size="small"
                      color="success"
                      onClick={() => purchaseSweet(s.id)}
                    >
                      Purchase
                    </Button>
                    <Button
                      variant="outlined"
                      size="small"
                      color="secondary"
                      onClick={() => restockSweet(s.id)}
                    >
                      Restock
                    </Button>
                  </Stack>
                </Card>
              </Grid>
            ))}
          </Grid>
        </>
      )}
    </Box>
  );
}
