import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  SafeAreaView,
  Alert,
  TextInput,
  Button
} from 'react-native';

import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

const FAVORITES_KEY = '@my_favorites_ids';

export default function App() {
  // États principaux
  const [users, setUsers] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  
  // États pour les défis
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');

  // Chargement initial
  useEffect(() => {
    loadData();
  }, []);

  // 1. Chargement des données (API + Storage)
  const loadData = async () => {
    setIsLoading(true);
    try {
      // A. Appel API
      const response = await axios.get('https://jsonplaceholder.typicode.com/users');
      setUsers(response.data);

      // B. Chargement des favoris
      const storedFavs = await AsyncStorage.getItem(FAVORITES_KEY);
      if (storedFavs) {
        setFavorites(JSON.parse(storedFavs));
      }
    } catch (error) {
      Alert.alert("Erreur", "Impossible de charger les données");
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  // 2. Gestion des favoris
  const toggleFavorite = async (userId) => {
    try {
      let newFavorites;
      if (favorites.includes(userId)) {
        newFavorites = favorites.filter(id => id !== userId);
      } else {
        newFavorites = [...favorites, userId];
      }

      setFavorites(newFavorites);
      await AsyncStorage.setItem(FAVORITES_KEY, JSON.stringify(newFavorites));
    } catch (error) {
      console.error("Erreur de sauvegarde", error);
    }
  };

  // DÉFI 2 : Effacer tous les favoris
  const clearAllFavorites = async () => {
    Alert.alert(
      "Confirmation",
      "Voulez-vous vraiment supprimer tous les favoris ?",
      [
        { text: "Annuler", style: "cancel" },
        {
          text: "Supprimer",
          style: "destructive",
          onPress: async () => {
            try {
              await AsyncStorage.removeItem(FAVORITES_KEY);
              setFavorites([]);
              Alert.alert("Succès", "Tous les favoris ont été supprimés.");
            } catch (error) {
              console.error(error);
              Alert.alert("Erreur", "Impossible de supprimer les favoris.");
            }
          }
        }
      ]
    );
  };

  // DÉFI 3 : Ajouter un utilisateur via POST
  const addUser = async () => {
    if (!newName.trim() || !newEmail.trim()) {
      Alert.alert("Erreur", "Veuillez remplir tous les champs");
      return;
    }

    try {
      const response = await axios.post('https://jsonplaceholder.typicode.com/users', {
        name: newName,
        email: newEmail,
        id: users.length + 1 // ID temporaire
      });

      // L'API retourne un objet avec un ID unique (généralement 11 pour JSONPlaceholder)
      const newUser = {
        ...response.data,
        id: users.length > 0 ? Math.max(...users.map(u => u.id)) + 1 : 11
      };

      setUsers([...users, newUser]);
      setNewName('');
      setNewEmail('');
      Alert.alert("Succès", "Utilisateur ajouté (simulation)");
    } catch (error) {
      console.error(error);
      Alert.alert("Erreur", "Impossible d'ajouter l'utilisateur");
    }
  };

  // Préparation des données pour la liste (avec filtre)
  const getFilteredUsers = () => {
    if (showFavoritesOnly) {
      return users.filter(user => favorites.includes(user.id));
    }
    return users;
  };

  // Composant d'item
  const renderItem = ({ item }) => {
    const isFav = favorites.includes(item.id);

    return (
      <View style={styles.card}>
        <View>
          <Text style={styles.name}>{item.name}</Text>
          <Text style={styles.email}>{item.email}</Text>
          <Text style={styles.id}>ID: {item.id}</Text>
        </View>

        <TouchableOpacity
          onPress={() => toggleFavorite(item.id)}
          style={[styles.favButton, isFav ? styles.favActive : styles.favInactive]}
        >
          <Text style={styles.favText}>{isFav ? "★" : "☆"}</Text>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.header}>📱 Mon Répertoire API</Text>

      {/* DÉFI 3 : Formulaire d'ajout */}
      <View style={styles.formContainer}>
        <Text style={styles.formTitle}>Ajouter un utilisateur</Text>
        <TextInput
          style={styles.input}
          placeholder="Nom complet"
          value={newName}
          onChangeText={setNewName}
        />
        <TextInput
          style={styles.input}
          placeholder="Email"
          value={newEmail}
          onChangeText={setNewEmail}
          keyboardType="email-address"
        />
        <Button title="Ajouter" onPress={addUser} color="#4CAF50" />
      </View>

      {/* DÉFI 1 & 2 : Boutons de contrôle */}
      <View style={styles.controlContainer}>
        <TouchableOpacity
          style={[styles.controlButton, showFavoritesOnly && styles.controlButtonActive]}
          onPress={() => setShowFavoritesOnly(!showFavoritesOnly)}
        >
          <Text style={styles.controlButtonText}>
            {showFavoritesOnly ? "📋 Tout afficher" : "⭐ Favoris uniquement"}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.controlButton, styles.clearButton]}
          onPress={clearAllFavorites}
        >
          <Text style={styles.controlButtonText}>🗑️ Effacer tout</Text>
        </TouchableOpacity>
      </View>

      {/* Indicateurs */}
      <View style={styles.infoContainer}>
        <Text style={styles.infoText}>
          Total: {getFilteredUsers().length} utilisateur(s)
          {showFavoritesOnly && ` (${favorites.length} favori(s))`}
        </Text>
      </View>

      {/* Liste ou loader */}
      {isLoading ? (
        <View style={styles.loaderContainer}>
          <ActivityIndicator size="large" color="#0000ff" />
          <Text style={styles.loadingText}>Chargement des contacts...</Text>
        </View>
      ) : (
        <FlatList
          data={getFilteredUsers()}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>
                {showFavoritesOnly ? "Aucun favori" : "Aucun utilisateur"}
              </Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    paddingTop: 40,
  },
  header: {
    fontSize: 26,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 15,
    color: '#333',
  },
  // Formulaire
  formContainer: {
    backgroundColor: 'white',
    padding: 16,
    marginHorizontal: 16,
    borderRadius: 10,
    marginBottom: 16,
    elevation: 3,
  },
  formTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 10,
    color: '#555',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 6,
    padding: 10,
    marginBottom: 10,
    backgroundColor: '#fafafa',
  },
  // Contrôles
  controlContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  controlButton: {
    backgroundColor: '#e0e0e0',
    paddingVertical: 10,
    paddingHorizontal: 15,
    borderRadius: 8,
    minWidth: '48%',
    alignItems: 'center',
  },
  controlButtonActive: {
    backgroundColor: '#fff3cd',
  },
  clearButton: {
    backgroundColor: '#ffebee',
  },
  controlButtonText: {
    fontWeight: '600',
    color: '#333',
  },
  // Infos
  infoContainer: {
    paddingHorizontal: 16,
    marginBottom: 10,
  },
  infoText: {
    color: '#666',
    fontSize: 14,
    textAlign: 'center',
  },
  // Loader
  loaderContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    color: '#666',
  },
  // Liste
  list: {
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    color: '#999',
    fontSize: 16,
  },
  // Card
  card: {
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 10,
    marginBottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  name: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  email: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  id: {
    fontSize: 12,
    color: '#999',
    marginTop: 2,
  },
  favButton: {
    padding: 10,
    borderRadius: 20,
    width: 50,
    alignItems: 'center',
  },
  favActive: {
    backgroundColor: '#fff3cd',
  },
  favInactive: {
    backgroundColor: '#f0f0f0',
  },
  favText: {
    fontSize: 24,
    color: '#f1c40f',
  },
});