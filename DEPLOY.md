# Como desplegar en vps

bash ./scripts/crear_archivo.sh

scp -i /Users/cris/.ssh/id_claw_rsa wa_agent_DATE.zip root@100.126.192.120:/root

# Si cambia

scp -i /Users/cris/.ssh/id_claw_rsa .env root@100.126.192.120:/root/wa_agent/

# Si se agregan mas vectores a la db

rsync -avzP -e "ssh -i /Users/cris/.ssh/id_claw_rsa" ./.lancedb root@100.126.192.120:/root/wa_agent/

# En el vps

cd wa_agent
 tmux new -s bot
 yarn bot
Ctrl + B - D

# Para volver a abrir la sesion anterior

tmux attach -t bot
