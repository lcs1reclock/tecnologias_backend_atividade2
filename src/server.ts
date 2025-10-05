import express, { type Request, type Response } from 'express';
import cors from 'cors'
import { PrismaClient, Prisma } from "@prisma/client";
import { z, ZodError } from 'zod';

const prisma = new PrismaClient();

// cria uma instancia da aplicação Express
const app = express();
app.use(cors({ origin: 'http://localhost:5173' }));
app.use(express.json());

// Define a porta em que o servidor vai rodar
const PORT = 3001;

app.listen(PORT, () => {
    console.log("Servidor rodando com sucesso em http://localhost:" + PORT);
});

app.get('/', (req: Request, res: Response) => {
    // retornar status do serviço
    res.json({ status: "OK" });
});

app.get('/api/products', async (req: Request, res: Response) => {
    // buscar todos os produtos
    try {
        const products = await prisma.product.findMany();
        return res.status(200).json(products);
    } catch (error) {
        return res.status(500).json({ error: 'Erro ao listar produtos' });
    }
});

app.get('/api/products/:id', async (req: Request, res: Response) => {
    //const { id } = req.params;
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ error: "ID do produto inválido" });
    }

    try {
        const produtos = await prisma.product.findUnique({
            where: {
                id: id
            }
        });

        if (!produtos) {
            res.status(404).json({ error: "Produto não encontrado" });
        } else {
            return res.status(200).json(produtos);
        }
    } catch (erro) {
        return res.status(500).json({ error: "Erro ao consultar produto!" });
    }

});



/* 
    Schema Zod
*/

export const createProductSchema = z.object({
    title: z.string().min(3, "Titulo deve ter pelo menos 3 caracteres"),
    description: z.string().min(10, "Descrição deve ter pelo menos 3 caracteres"),
    price: z.coerce.number().positive("Preço deve ser maior que zero"),
    imageUrl: z.string().min(1, "ImageUrl não pode ser vazio"),
    isFeatured: z.coerce.boolean().optional().default(false)
});

app.post('/api/products', async (req: Request, res: Response) => {
    try {
        const data = createProductSchema.parse(req.body);
        const newProduct = await prisma.product.create({ data });
        return res.status(201).json(newProduct);
    } catch (error) {
        if (error instanceof ZodError) {
            return res.status(400).json({
                error: 'Payload invalido',
                issues: error.issues.map((e) => ({
                    path: e.path.join("."),
                    message: e.message
                }))
            })
        }
        return res.status(500).json({ error: "Erro ao inserir produto" });
    }
});

const updateProductSchema = createProductSchema.partial();

app.put('/api/products/:id', async (req: Request, res: Response) => {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ error: "ID invalido!" });
    }

    try {
        const data = updateProductSchema.parse(req.body);
        const updated = await prisma.product.update({ where: { id }, data });
        return res.status(201).json(updated);
    } catch (error) {
        if (error instanceof ZodError) {
            return res.status(400).json({
                error: 'Payload invalido',
                issues: error.issues.map((e) => ({
                    path: e.path.join("."),
                    message: e.message
                }))
            })
        }
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code == "P2025") {
            return res.status(404).json({ error: "Produto não encontrado" });
        }
        return res.status(500).json({ error: "erro ao atualizar produto" })
    }

});


app.delete('/api/products/:id', async (req: Request, res: Response) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ error: "ID invalido!" });
    }

    try {
        await prisma.product.delete({ where: { id } });
        return res.status(204).send();
    } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code == "P2025") {
            return res.status(404).json({ error: "Produto não encontrado" });
        }
        res.status(404).json({ error: "Erro interno ao deletar produto!" });
    }
});