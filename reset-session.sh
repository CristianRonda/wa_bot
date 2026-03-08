#!/usr/bin/env bash

echo "🧹 Limpiando sesión de WhatsApp..."

# Eliminar carpeta de autenticación
if [ -d "auth_info" ]; then
    rm -rf auth_info
    echo "✅ Carpeta auth_info/ eliminada"
else
    echo "ℹ️ No existe la carpeta auth_info/"
fi

echo ""
echo "✨ Sesión limpiada. Ahora puedes ejecutar:"
echo "   bun run bot"
echo ""
