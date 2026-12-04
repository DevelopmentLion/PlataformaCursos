import React, { createContext, useContext, useState, useEffect } from 'react';
import { CartItem } from '../types/cart';
import { useAuth } from './AuthContext';
import { savedCoursesService } from '../services/savedCoursesService';

interface CartContextType {
  cart: CartItem[];
  addToCart: (course: CartItem) => void;
  removeFromCart: (courseId: string) => void;
  updateQuantity: (courseId: string, quantity: number) => void;
  clearCart: () => void;
  cartTotal: number;
  cartCount: number;
  savedCourses: string[];
  toggleSaveCourse: (courseId: string) => void;
  isCourseSaved: (courseId: string) => boolean;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [cart, setCart] = useState<CartItem[]>([]);
  const [savedCourses, setSavedCourses] = useState<string[]>([]);

  useEffect(() => {
    // Cargar carrito del localStorage al iniciar
    const storedCart = localStorage.getItem('cart');
    if (storedCart) {
      setCart(JSON.parse(storedCart));
    }
  }, []);

  useEffect(() => {
    // Guardar carrito en localStorage cuando cambie
    localStorage.setItem('cart', JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    let cancelled = false;

    const cargarGuardados = async () => {
      // Sin sesión se mantiene una lista local de invitado.
      if (!user) {
        const guest = localStorage.getItem('savedCourses');
        if (!cancelled) {
          try {
            setSavedCourses(guest ? JSON.parse(guest) : []);
          } catch {
            setSavedCourses([]);
          }
        }
        return;
      }

      try {
        let ids = await savedCoursesService.getCursoIds(user.id);

        // Migración única de la lista antigua de invitado a la cuenta.
        const guest = localStorage.getItem('savedCourses');
        if (ids.length === 0 && guest) {
          try {
            const guestIds = JSON.parse(guest);
            if (Array.isArray(guestIds) && guestIds.length > 0) {
              for (const cursoId of guestIds) {
                await savedCoursesService.add(user.id, String(cursoId));
              }
              ids = await savedCoursesService.getCursoIds(user.id);
              localStorage.removeItem('savedCourses');
            }
          } catch {
            // Si la lista antigua no es válida, se ignora.
          }
        }

        if (!cancelled) setSavedCourses(ids);
      } catch {
        if (!cancelled) setSavedCourses([]);
      }
    };

    cargarGuardados();
    return () => {
      cancelled = true;
    };
  }, [user]);

  const addToCart = (course: CartItem) => {
    setCart((prevCart) => {
      const existingItem = prevCart.find((item) => item.id === course.id);
      if (existingItem) {
        return prevCart.map((item) =>
          item.id === course.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prevCart, { ...course, quantity: 1 }];
    });
  };

  const removeFromCart = (courseId: string) => {
    setCart((prevCart) => prevCart.filter((item) => item.id !== courseId));
  };

  const updateQuantity = (courseId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(courseId);
      return;
    }
    setCart((prevCart) =>
      prevCart.map((item) => (item.id === courseId ? { ...item, quantity } : item))
    );
  };

  const clearCart = () => {
    setCart([]);
  };

  const toggleSaveCourse = (courseId: string) => {
    const wasSaved = savedCourses.includes(courseId);
    const next = wasSaved
      ? savedCourses.filter((id) => id !== courseId)
      : [...savedCourses, courseId];

    // Actualización optimista para que la estrella responda al instante.
    setSavedCourses(next);

    if (!user) {
      localStorage.setItem('savedCourses', JSON.stringify(next));
      return;
    }

    savedCoursesService
      .toggle(user.id, courseId)
      .then((ids) => setSavedCourses(ids))
      .catch(() =>
        setSavedCourses(
          wasSaved ? [...next, courseId] : next.filter((id) => id !== courseId),
        ),
      );
  };

  const isCourseSaved = (courseId: string) => {
    return savedCourses.includes(courseId);
  };

  const cartTotal = cart.reduce((total, item) => total + item.price * item.quantity, 0);
  const cartCount = cart.reduce((count, item) => count + item.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        cart,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        cartTotal,
        cartCount,
        savedCourses,
        toggleSaveCourse,
        isCourseSaved,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};
