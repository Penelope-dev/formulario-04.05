// crud.js - Operações CRUD com Realtime Database
import { db } from "./firebaseConfig.js";
import { ref, set, push, get, update, remove } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js";

const COLLECTION_NAME = "atletas";

export function getUltimos30Dias() {
    const dias = [];
    const hoje = new Date();
    
    for (let i = 29; i >= 0; i--) {
        const data = new Date(hoje);
        data.setDate(hoje.getDate() - i);
        const dataStr = data.toISOString().split('T')[0];
        const display = data.toLocaleDateString('pt-BR');
        dias.push({ dataStr, display, date: data });
    }
    
    return dias;
}

export async function getAllAtletas() {
    try {
        const atletasRef = ref(db, COLLECTION_NAME);
        const snapshot = await get(atletasRef);
        
        const atletas = [];
        if (snapshot.exists()) {
            const data = snapshot.val();
            Object.keys(data).forEach(key => {
                const atleta = data[key];
                atletas.push({ id: key, ...atleta });
            });
        }
        
        return atletas;
    } catch (error) {
        console.error("❌ Erro ao buscar atletas:", error);
        return [];
    }
}

export async function getTemposAtleta(atletaId) {
    try {
        const temposRef = ref(db, `${COLLECTION_NAME}/${atletaId}/tempos`);
        const snapshot = await get(temposRef);
        
        const tempos = [];
        if (snapshot.exists()) {
            const data = snapshot.val();
            Object.keys(data).forEach(key => {
                tempos.push({ data: key, tempo: data[key] });
            });
        }
        
        return tempos;
    } catch (error) {
        console.error("❌ Erro ao buscar tempos:", error);
        return [];
    }
}

export async function saveTempo(atletaId, data, tempo) {
    try {
        const tempoRef = ref(db, `${COLLECTION_NAME}/${atletaId}/tempos/${data}`);
        await set(tempoRef, parseFloat(tempo));
        console.log(`✅ Tempo salvo: ${atletaId} - ${data} = ${tempo}s`);
        return true;
    } catch (error) {
        console.error("❌ Erro ao salvar tempo:", error);
        throw error;
    }
}

export async function addAtleta(nome, fotoUrl, turma) {
    try {
        if (!nome.trim()) {
            throw new Error("Nome é obrigatório!");
        }
        
        const novoAtleta = {
            nome: nome.trim(),
            foto: fotoUrl?.trim() || `https://ui-avatars.com/api/?background=2c9c7c&color=fff&name=${encodeURIComponent(nome.trim())}`,
            turma: turma?.trim() || "Não informada",
            createdAt: new Date().toISOString(),
            tempos: {}
        };
        
        const atletasRef = ref(db, COLLECTION_NAME);
        const newAtletaRef = push(atletasRef);
        await set(newAtletaRef, novoAtleta);
        
        return { id: newAtletaRef.key, ...novoAtleta };
        
    } catch (error) {
        console.error("❌ Erro ao adicionar atleta:", error);
        throw error;
    }
}

export async function deleteAtleta(atletaId) {
    try {
        const atletaRef = ref(db, `${COLLECTION_NAME}/${atletaId}`);
        await remove(atletaRef);
        return true;
    } catch (error) {
        console.error("❌ Erro ao excluir atleta:", error);
        throw error;
    }
}

export async function getMelhorTempoDeCadaAtleta(atletaId) {
    try {
        const tempos = await getTemposAtleta(atletaId);
        if (tempos.length === 0) return null;
        
        let melhor = tempos[0];
        for (const tempo of tempos) {
            if (tempo.tempo < melhor.tempo) {
                melhor = tempo;
            }
        }
        return melhor;
    } catch (error) {
        console.error("❌ Erro ao buscar melhor tempo:", error);
        return null;
    }
}

export async function getRankingCompleto() {
    const atletas = await getAllAtletas();
    const ranking = [];
    
    for (const atleta of atletas) {
        const melhorTempo = await getMelhorTempoDeCadaAtleta(atleta.id);
        if (melhorTempo) {
            ranking.push({
                id: atleta.id,
                nome: atleta.nome,
                turma: atleta.turma,
                foto: atleta.foto,
                melhorTempo: melhorTempo.tempo,
                melhorTempoData: melhorTempo.data
            });
        }
    }
    
    ranking.sort((a, b) => a.melhorTempo - b.melhorTempo);
    return ranking;
}