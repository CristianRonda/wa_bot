#!/bin/bash

# Script para crear un archivo ZIP del proyecto, excluyendo los archivos ignorados por Git.

# Define el nombre del archivo de salida.
# Usamos la fecha y hora para crear un nombre único en cada ejecución.
OUTPUT_FILE="wa_agent_$(date +'%Y%m%d_%H%M%S').zip"

echo "Generando lista de archivos desde Git..."

# 'git ls-files' obtiene la lista de todos los archivos que Git está rastreando.
# '|' (pipe) envía esa lista directamente al comando 'zip'.
# 'zip -@' recibe la lista de archivos desde la entrada estándar y los empaqueta.
# El nombre del archivo ZIP se pasa como argumento final.
git ls-files | zip -@ "$OUTPUT_FILE"

echo "----------------------------------------------------"
echo "¡Archivo '$OUTPUT_FILE' creado con éxito!"
echo "Contiene todos los archivos del proyecto rastreados por Git."
echo "----------------------------------------------------"
