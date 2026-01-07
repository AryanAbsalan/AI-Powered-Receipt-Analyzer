import React, { useEffect, useState } from "react";
import { useParams } from 'react-router-dom';
import { usePuterStore } from   "../lib/puter";
import Navbar from "../components/Navbar";
import { BrainCircuit, CheckCircle, Flame, DollarSign, Leaf, ShoppingCart } from "lucide-react";
import type { ReceiptAnalysis, ReceiptData } from "../types/types";

interface StoredData {
    id: string;
    fileName: string;
    imagePath: string;
    analysis: ReceiptAnalysis;
}

const ReceiptAnalysis = () => {
    const { id } = useParams<{ id: string }>();
    const { kv } = usePuterStore();
    const [data, setData] = useState<StoredData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchData = async () => {
            if (!id) {
                setError("No receipt ID provided.");
                setLoading(false);
                return;
            }
            try {
                const result = await kv.get(`receipt:${id}`);
                if (result) {
                    const parsedData = JSON.parse(result) as StoredData;
                    setData(parsedData);
                } else {
                    setError(`Receipt analysis with ID ${id} not found.`);
                }
            } catch (e) {
                setError("Failed to fetch analysis from Puter KV.");
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, [id, kv]);
    
    const AnalysisCard: React.FC<{
        icon: React.ReactNode;
        title: string;
        value: string | number;
        color: string;
    }> = ({ icon, title, value, color }) => (
        <div className={`p-4 rounded-xl shadow-lg border border-slate-100 bg-white`}>
            <div className={`flex items-center justify-between`}>
                <h3 className="text-sm font-medium text-slate-500">{title}</h3>
                <div className={`p-2 rounded-full text-white ${color}`}>{icon}</div>
            </div>
            <p className="mt-2 text-3xl font-bold text-slate-800">{value}</p>
        </div>
    );

    if (loading) return <div className="text-center p-20">Loading analysis...</div>;
    if (error) return <div className="text-center p-20 text-red-600">Error: {error}</div>;
    if (!data) return <div className="text-center p-20">Analysis data is missing.</div>;

    const analysis = data.analysis;

    return (
        <main>
            <Navbar />
            <section className="main-section pt-16">
                <div className="page-heading">
                    <h1 className="text-4xl font-extrabold text-slate-800 mb-2">
                        {data.fileName} Analysis
                    </h1>
                    <p className="text-slate-500 mb-8">
                        Insights powered by Puter AI, analyzed on {analysis.purchaseDate} at {analysis.supermarket}.
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-10">
                    <AnalysisCard
                        icon={<DollarSign className="w-5 h-5" />}
                        title="Total Spent"
                        value={`$${analysis.totalAmount.toFixed(2)}`}
                        color="bg-green-500"
                    />
                    <AnalysisCard
                        icon={<Leaf className="w-5 h-5" />}
                        title="Health Score"
                        value={`${analysis.healthScore}%`}
                        color={analysis.healthScore > 70 ? "bg-emerald-500" : analysis.healthScore > 50 ? "bg-yellow-500" : "bg-red-500"}
                    />
                    <AnalysisCard
                        icon={<ShoppingCart className="w-5 h-5" />}
                        title="Total Items"
                        value={analysis.extractedItems.length}
                        color="bg-blue-500"
                    />
                    <AnalysisCard
                        icon={<BrainCircuit className="w-5 h-5" />}
                        title="AI Summary"
                        value={analysis.summary.substring(0, 30) + '...'}
                        color="bg-indigo-500"
                    />
                </div>
                
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Left Column: Image and Recommendations */}
                    <div className="lg:col-span-1 space-y-6">
                        <div className="bg-white p-4 rounded-xl shadow-lg border border-slate-100">
                            <h2 className="text-xl font-bold mb-3 text-slate-700">Original Receipt</h2>
                            <img 
                                src={`/fs${data.imagePath}`} // Assuming Puter serves FS content via a virtual /fs path
                                alt="Analyzed Receipt"
                                className="w-full h-auto object-contain max-h-96 rounded-lg border border-slate-200"
                            />
                        </div>
                        
                        <div className="bg-white p-6 rounded-xl shadow-lg border border-slate-100">
                            <h2 className="text-xl font-bold mb-4 text-slate-700">AI Recommendations</h2>
                            <ul className="space-y-3">
                                {analysis.recommendations.map((rec, index) => (
                                    <li key={index} className="flex items-start gap-3 text-slate-600">
                                        <CheckCircle className="w-5 h-5 text-emerald-500 flex-shrink-0 mt-1" />
                                        <span>{rec}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>
                    
                    {/* Right Column: Extracted Items */}
                    <div className="lg:col-span-2 bg-white p-6 rounded-xl shadow-lg border border-slate-100">
                        <h2 className="text-xl font-bold mb-4 text-slate-700">Extracted Items</h2>
                        <table className="min-w-full divide-y divide-slate-200">
                            <thead className="bg-slate-50">
                                <tr>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Item</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Category</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Qty</th>
                                    <th className="px-6 py-3 text-right text-xs font-medium text-slate-500 uppercase tracking-wider">Price</th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-slate-200">
                                {analysis.extractedItems.map((item, index) => (
                                    <tr key={index}>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-slate-900">{item.name}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">{item.category}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">{item.quantity}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-right font-medium text-slate-900">${item.price.toFixed(2)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </section>
        </main>
    );
};
export default ReceiptAnalysis;